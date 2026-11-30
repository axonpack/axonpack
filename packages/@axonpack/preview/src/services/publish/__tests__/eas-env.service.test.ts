import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { ENV, readConfig } from "../../cli/config.service";
import { buildBundle } from "../bundle.service";
import { applyEasEnv, pullEasEnv } from "../eas-env.service";

// The export's spawn goes through the same mock as eas, so one list holds every command.
jest.mock("node:child_process", () => {
  const execFileSync = jest.fn();
  return {
    execFileSync,
    spawn: (cmd: string, args: string[], options: object) => {
      const { EventEmitter } =
        jest.requireActual<typeof import("node:events")>("node:events");
      const child = new EventEmitter();
      execFileSync(cmd, args, options);
      setImmediate(() => child.emit("exit", 0, null));
      return child;
    },
  };
});
jest.mock("../../cli/project.service", () => ({
  appRequire: () =>
    jest
      .requireActual<typeof import("node:module")>("node:module")
      .createRequire(require.resolve("expo/package.json")),
}));
const run = execFileSync as unknown as jest.Mock;
// Every temp folder a test makes, deleted after the file's tests.
const made: string[] = [];
const temp = (name: string) => {
  const dir = mkdtempSync(join(tmpdir(), `preview-${name}-`));
  made.push(dir);
  return dir;
};
afterAll(() =>
  made.forEach((dir) => rmSync(dir, { recursive: true, force: true })),
);
const outDir = () => join(temp("run"), "out");
const filesDir = () => join(temp("run"), "env");

const pulledFile = () => {
  const args: string[] = run.mock.calls[0][1];
  return args[args.indexOf("--path") + 1];
};

// What eas-cli 20 writes: plain and sensitive values, and secrets as comments.
const pulled = `# Environment: preview

API_URL=https://preview.example.com
SHARED=from-eas
# SECRET_KEY=***** (secret)`;

const pullWrites = (content: string) =>
  run.mockImplementationOnce((_cmd, args: string[]) => {
    writeFileSync(args[args.indexOf("--path") + 1], content);
    return "";
  });

const failsWith = (error: object) =>
  run.mockImplementationOnce(() => {
    throw Object.assign(new Error("Command failed: eas env:pull"), error);
  });

beforeEach(() => run.mockReset());

test("pulls with eas env:pull into a temp file outside the project, and deletes it", () => {
  pullWrites(pulled);
  expect(pullEasEnv("/app", "preview", filesDir())).toEqual({
    API_URL: "https://preview.example.com",
    SHARED: "from-eas",
  });
  expect(run).toHaveBeenCalledWith(
    "eas",
    expect.arrayContaining([
      "env:pull",
      "--environment",
      "preview",
      "--non-interactive",
    ]),
    expect.objectContaining({ cwd: "/app" }),
  );
  expect(pulledFile().startsWith("/app")).toBe(false);
  expect(existsSync(dirname(pulledFile()))).toBe(false);
});

test("the temp file is deleted when eas fails too", () => {
  run.mockImplementationOnce((_cmd, args: string[]) => {
    writeFileSync(args[args.indexOf("--path") + 1], pulled);
    throw new Error("boom");
  });
  expect(() => pullEasEnv("/app", "preview", filesDir())).toThrow("boom");
  expect(existsSync(dirname(pulledFile()))).toBe(false);
});

test("the values reach the export's environment, and the shell's own values win", async () => {
  const env = process.env;
  process.env = { ...env, SHARED: "from-shell" };
  try {
    pullWrites(pulled);
    applyEasEnv("/app", "preview", filesDir());
    let exportEnv: Record<string, string | undefined> = {};
    run.mockImplementationOnce((_cmd, args: string[], { env }) => {
      exportEnv = env;
      writeFileSync(
        args[args.indexOf("--bundle-output") + 1],
        Buffer.alloc(16),
      );
      return "";
    });
    // publish hands the export the CLI's env.
    await buildBundle("/app", "android", {
      outDir: outDir(),
      env: process.env,
    });
    expect(run.mock.calls[1][0]).toBe(process.execPath);
    expect(exportEnv.API_URL).toBe("https://preview.example.com");
    expect(exportEnv.SHARED).toBe("from-shell");
    expect(exportEnv.SECRET_KEY).toBeUndefined();
  } finally {
    process.env = env;
  }
});

describe("says what to do when eas", () => {
  test("is not installed", () => {
    failsWith({ code: "ENOENT" });
    expect(() => pullEasEnv("/app", "preview", filesDir())).toThrow(
      "npm install -g eas-cli",
    );
  });

  test("is not logged in", () => {
    failsWith({
      status: 1,
      stdout:
        "An Expo user account is required to proceed.\nEither log in with eas login or set the EXPO_TOKEN environment variable",
      stderr: "    Error: env:pull command failed.\n",
    });
    expect(() => pullEasEnv("/app", "preview", filesDir())).toThrow(
      "run eas login",
    );
  });

  test("has no project linked", () => {
    failsWith({
      status: 1,
      stdout:
        "EAS project not configured.\nMust configure EAS project by running 'eas init' before this command can be run in non-interactive mode.\n",
      stderr: "    Error: env:pull command failed.\n",
    });
    expect(() => pullEasEnv("/app", "preview", filesDir())).toThrow(
      "linked to EAS: run eas init",
    );
  });

  test("fails another way: its own output is passed on", () => {
    failsWith({ status: 1, stdout: "", stderr: "Environment not found\n" });
    expect(() => pullEasEnv("/app", "staging", filesDir())).toThrow(
      "eas env:pull --environment staging failed:\nEnvironment not found",
    );
  });
});

test("without --environment the build never calls eas", async () => {
  run.mockImplementationOnce((_cmd, args: string[]) => {
    writeFileSync(args[args.indexOf("--bundle-output") + 1], Buffer.alloc(16));
    return "";
  });
  await buildBundle("/app", "ios", { outDir: outDir(), env: process.env });
  expect(run.mock.calls.map(([cmd]) => cmd)).toEqual([process.execPath]);
});

test("publish settings: the shell wins over EAS, and EAS over Expo's env files", () => {
  const project = mkdtempSync(join(tmpdir(), "preview-precedence-"));
  writeFileSync(
    join(project, ".env.local"),
    `${ENV.url}=http://file/from-file\n${ENV.accessKeyId}=file-id\n${ENV.secretAccessKey}=file-secret\n${ENV.region}=file-region\n`,
  );
  pullWrites(
    `${ENV.url}=http://eas/from-eas\n${ENV.accessKeyId}=eas-id\n${ENV.secretAccessKey}=eas-secret\n`,
  );
  const env: Record<string, string | undefined> = {
    [ENV.secretAccessKey]: "shell-secret",
  };
  applyEasEnv(project, "preview", filesDir(), env);
  expect(readConfig(project, env)).toMatchObject({
    bucket: "from-eas",
    region: "file-region",
    credentials: { accessKeyId: "eas-id", secretAccessKey: "shell-secret" },
  });
});

describe("file-type variables", () => {
  /** What eas-cli does with one: the file in the project's .eas/.env/, its path as the value. */
  const pullWritesFile = (project: string) =>
    run.mockImplementationOnce((_cmd, args: string[]) => {
      const dir = join(project, ".eas/.env");
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "SERVICE_FILE"), "{ service }");
      writeFileSync(
        args[args.indexOf("--path") + 1],
        `SERVICE_FILE=${join(dir, "SERVICE_FILE")}\nAPI_URL=https://api\n`,
      );
      return "";
    });

  test("are moved out of the project, and the value points at the moved file", () => {
    const project = temp("project");
    const files = filesDir();
    pullWritesFile(project);

    const values = pullEasEnv(project, "preview", files);

    expect(values).toEqual({
      SERVICE_FILE: join(files, "SERVICE_FILE"),
      API_URL: "https://api",
    });
    expect(readFileSync(values.SERVICE_FILE, "utf8")).toBe("{ service }");
    expect(existsSync(join(project, ".eas"))).toBe(false);
  });

  test("what the project already had in .eas stays, and only the pulled files go", () => {
    const project = temp("project");
    mkdirSync(join(project, ".eas/build"), { recursive: true });
    writeFileSync(join(project, ".eas/build/build.yml"), "build: {}");
    mkdirSync(join(project, ".eas/.env"));
    writeFileSync(join(project, ".eas/.env/MINE"), "mine");
    pullWritesFile(project);

    pullEasEnv(project, "preview", filesDir());

    expect(readdirSync(join(project, ".eas/.env"))).toEqual(["MINE"]);
    expect(readFileSync(join(project, ".eas/build/build.yml"), "utf8")).toBe(
      "build: {}",
    );
  });

  test("a file the project already had stays where it is, and the value points at a copy", () => {
    const project = temp("project");
    mkdirSync(join(project, ".eas/.env"), { recursive: true });
    writeFileSync(join(project, ".eas/.env/SERVICE_FILE"), "old");
    const files = filesDir();
    pullWritesFile(project);

    const values = pullEasEnv(project, "preview", files);

    expect(existsSync(join(project, ".eas/.env/SERVICE_FILE"))).toBe(true);
    expect(values.SERVICE_FILE).toBe(join(files, "SERVICE_FILE"));
  });
});
