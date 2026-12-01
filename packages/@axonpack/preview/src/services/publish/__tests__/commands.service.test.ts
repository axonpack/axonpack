import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { S3Config } from "../../s3/s3.service";
import { PLUGIN_NAME } from "../../../utils/config/expo-config.util";
import { fingerprint } from "../../cli/project.service";
import { buildBundle } from "../bundle.service";
import { PublishOptions, prune, publish, unpublish } from "../commands.service";
import { prepareCopy, removeInBackground } from "../copy.service";
import { readIndexes } from "../list.service";
import { groupPreviews } from "../../../utils/publish/list.util";
import { buildFileSets, readFileSets } from "../file-sets.service";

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

const mockBundle = join(
  mkdtempSync(join(tmpdir(), "preview-commands-")),
  "main.jsbundle",
);
writeFileSync(mockBundle, "bundle bytes");

jest.mock("../bundle.service", () => ({
  buildBundle: jest.fn(() => ({
    files: [
      {
        absolutePath: mockBundle,
        path: "main.jsbundle",
        sha256: "a".repeat(64),
        size: 12,
      },
    ],
    hermesVersion: 96,
  })),
}));
jest.mock("../../cli/project.service", () => ({
  fingerprint: jest.fn(async () => "fp"),
}));
// A copy is a folder with the app in app/.
jest.mock("../copy.service", () => ({
  prepareCopy: jest.fn(
    ({ dest, platform }: { dest: string; platform: string }) => {
      const { mkdirSync: mkdir } =
        jest.requireActual<typeof import("node:fs")>("node:fs");
      mkdir(`${dest}/app`, { recursive: true });
      return { appDir: `${dest}/app`, env: { COPY: platform } };
    },
  ),
  removeInBackground: jest.fn(),
}));
jest.mock("../file-sets.service", () => ({
  buildFileSets: jest.fn(),
  readFileSets: jest.fn(() => ({ files: [] })),
}));

// One fake bucket: GET, HEAD, PUT with If-Match / If-None-Match, DELETE and ListObjectsV2.
const objects = new Map<string, { body: string; etag: string }>();
let writes = 0;
const bucket = async (input: string | URL, init?: RequestInit) => {
  const url = new URL(String(input));
  const method = init?.method ?? "GET";
  const headers = (init?.headers ?? {}) as Record<string, string>;
  if (url.searchParams.get("list-type") === "2") {
    const prefix = url.searchParams.get("prefix") ?? "";
    const keys = [...objects.keys()].filter((k) => k.startsWith(prefix));
    return new Response(
      `<ListBucketResult>${keys.map((k) => `<Key>${k}</Key>`).join("")}<IsTruncated>false</IsTruncated></ListBucketResult>`,
    );
  }
  const key = decodeURIComponent(url.pathname.replace(/^\/b\//, ""));
  const found = objects.get(key);
  if (method === "PUT") {
    if (headers["if-none-match"] === "*" && found)
      return new Response("", { status: 412 });
    if (headers["if-match"] && headers["if-match"] !== found?.etag)
      return new Response("", { status: 412 });
    objects.set(key, { body: String(init?.body), etag: `"${++writes}"` });
    return new Response("");
  }
  if (method === "DELETE") {
    objects.delete(key);
    return new Response(null, { status: 204 });
  }
  if (!found) return new Response("", { status: 404 });
  return new Response(method === "HEAD" ? null : found.body, {
    headers: { etag: found.etag },
  });
};

const s3 = (slug: string): S3Config => ({
  endpoint: "http://s3.test",
  bucket: "b",
  region: "us-east-1",
  slug,
});

const options = (slug: string, id: string): PublishOptions => ({
  projectRoot: "/app",
  config: { version: "1.0.0" },
  compatibility: "appVersion",
  s3: s3(slug),
  platforms: ["ios"],
  id,
  title: id,
  branch: id,
  commit: "abc",
  author: "Dev",
  changelog: "- a",
  work: temp("run"),
});

const listed = (slug: string) =>
  JSON.parse(objects.get(`${slug}/index/ios/version-1.0.0.json`)!.body)
    .previews as { id: string }[];

const written = () =>
  (process.stdout.write as jest.Mock).mock.calls.map(([text]) => String(text));

beforeEach(() => {
  jest.clearAllMocks();
  objects.clear();
  global.fetch = jest.fn(bucket) as typeof fetch;
  jest.spyOn(process.stdout, "write").mockImplementation(() => true);
});
afterEach(() => jest.restoreAllMocks());

test("two apps in one bucket each keep to their own folder", async () => {
  await publish(options("one", "task-1"));
  await publish(options("two", "task-1"));
  await publish(options("two", "task-2"));
  expect(
    [...objects.keys()].every(
      (k) => k.startsWith("one/") || k.startsWith("two/"),
    ),
  ).toBe(true);
  expect(listed("one").map((p) => p.id)).toEqual(["task-1"]);
  expect(
    listed("two")
      .map((p) => p.id)
      .sort(),
  ).toEqual(["task-1", "task-2"]);

  await unpublish(s3("one"), ["task-1"]);
  expect(listed("one")).toEqual([]);
  expect(
    listed("two")
      .map((p) => p.id)
      .sort(),
  ).toEqual(["task-1", "task-2"]);
  expect(objects.has("two/previews/ios/version-1.0.0/task-1.json")).toBe(true);

  await prune(s3("one"));
  expect(objects.has(`one/files/${"a".repeat(64)}`)).toBe(false);
  expect(objects.has(`two/files/${"a".repeat(64)}`)).toBe(true);
});

describe("list and unpublish", () => {
  test("list reads every build list, the emptied one too, and one row per publish", async () => {
    await publish({
      ...options("one", "task-1"),
      platforms: ["ios", "android"],
    });
    await publish(options("one", "task-2"));
    await unpublish(s3("one"), ["task-2"]);
    await publish({
      ...options("one", "task-3"),
      config: { version: "2.0.0" },
    });
    await unpublish(s3("one"), ["task-3"]);

    const indexes = await readIndexes(s3("one"));
    expect(indexes.map((i) => `${i.platform} ${i.key}`).sort()).toEqual([
      "android version-1.0.0",
      "ios version-1.0.0",
      "ios version-2.0.0",
    ]);
    expect(
      groupPreviews(indexes).map(({ id, listed }) => ({ id, listed })),
    ).toEqual([
      {
        id: "task-1",
        listed: [
          { platform: "android", key: "version-1.0.0" },
          { platform: "ios", key: "version-1.0.0" },
        ],
      },
    ]);
  });

  test("an empty bucket lists nothing", async () => {
    await expect(readIndexes(s3("one"))).resolves.toEqual([]);
  });

  test("unpublish takes several ids and sums up", async () => {
    for (const id of ["a", "b", "c"]) await publish(options("one", id));
    (process.stdout.write as jest.Mock).mockClear();
    await unpublish(s3("one"), ["a", "c"]);
    expect(listed("one").map((p) => p.id)).toEqual(["b"]);
    expect(written()).toEqual([
      "unpublished a from index/ios/version-1.0.0.json\n",
      "unpublished c from index/ios/version-1.0.0.json\n",
      "unpublished 2 previews\n",
    ]);
  });

  test("an id no list has gets a warning pointing at list, and the others are still removed", async () => {
    for (const id of ["a", "b"]) await publish(options("one", id));
    const errors = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);
    (process.stdout.write as jest.Mock).mockClear();
    await unpublish(s3("one"), ["nope", "a"]);
    expect(errors.mock.calls.map(([text]) => String(text))).toEqual([
      "warning: nope is not published. Run `preview list` to see the published ids.\n",
    ]);
    expect(written()).toEqual([
      "unpublished a from index/ios/version-1.0.0.json\n",
    ]);
    expect(listed("one").map((p) => p.id)).toEqual(["b"]);
    // Only unknown ids: warnings and nothing else, and no throw.
    await expect(unpublish(s3("one"), ["x", "y"])).resolves.toBeUndefined();
    expect(errors).toHaveBeenCalledTimes(3);
    expect(listed("one").map((p) => p.id)).toEqual(["b"]);
  });
});

test("a list write that landed before the connection dropped is read again, and the preview listed once", async () => {
  const index = "one/index/ios/version-1.0.0.json";
  let puts = 0;
  global.fetch = jest.fn(async (input: string | URL, init?: RequestInit) => {
    const res = await bucket(input, init);
    if (
      init?.method === "PUT" &&
      String(input).endsWith(index) &&
      ++puts === 1
    ) {
      // The bucket kept the write, but the answer never arrived.
      throw Object.assign(new TypeError("fetch failed"), {
        cause: Object.assign(new Error("read ECONNRESET"), {
          code: "ECONNRESET",
        }),
      });
    }
    return res;
  }) as typeof fetch;
  const realSetTimeout = global.setTimeout;
  jest
    .spyOn(global, "setTimeout")
    .mockImplementation(((fn: () => void) =>
      realSetTimeout(fn, 0)) as unknown as typeof setTimeout);

  await publish(options("one", "task-1"));

  // The first try landed, the repeat got 412, and the list was read and written again.
  expect(puts).toBe(3);
  expect(listed("one").map((p) => p.id)).toEqual(["task-1"]);
  const root = JSON.parse(objects.get("one/index.json")!.body);
  expect(root.versions[0].previews.map((p: { id: string }) => p.id)).toEqual([
    "task-1",
  ]);
});

test("says how many files were already in the bucket, and redraws one line in a terminal", async () => {
  const { isTTY, columns } = process.stdout;
  try {
    Object.assign(process.stdout, { isTTY: false });
    await publish(options("one", "task-1"));
    Object.assign(process.stdout, { isTTY: true, columns: 20 });
    await publish(options("one", "task-2"));
  } finally {
    Object.assign(process.stdout, { isTTY, columns });
  }
  expect(written()).toContain("ios: 1 files, 1 new, 0 already in the bucket\n");
  // Drawn when the file starts and again when it is done, cut to the width so it never wraps.
  expect(written()).toContain("\r\x1b[Kios: uploading 0/1 ");
  expect(written()).toContain("\r\x1b[Kios: uploading 1/1 ");
  expect(written()).toContain("ios: 1 files, 0 new, 1 already in the bucket\n");
});

describe("twelve files at a time", () => {
  const files = Array.from({ length: 45 }, (_, i) => ({
    absolutePath: mockBundle,
    path: `assets/${i}.png`,
    sha256: i.toString(16).padStart(64, "0"),
    size: 100_000,
  }));
  /**
   * The bucket above, answering each file request after `delay(key)` ms and refusing the PUT of
   * `refused`. It counts the file requests open at once and the files asked about.
   */
  const slowly = (delay: (key: string) => number, refused?: string) => {
    const seen = { open: 0, most: 0, puts: [] as string[], asked: new Set() };
    global.fetch = jest.fn(async (input: string | URL, init?: RequestInit) => {
      const key = new URL(String(input)).pathname.replace(/^\/b\/one\//, "");
      if (!key.startsWith("files/")) return bucket(input, init);
      seen.open++;
      seen.most = Math.max(seen.most, seen.open);
      seen.asked.add(key);
      if (init?.method === "PUT") seen.puts.push(key);
      await new Promise((resolve) => setTimeout(resolve, delay(key)));
      seen.open--;
      if (init?.method === "PUT" && key === refused)
        return new Response("", { status: 403 });
      return bucket(input, init);
    }) as typeof fetch;
    return seen;
  };
  const sent = (list: typeof files) => list.map((f) => `files/${f.sha256}`);

  test("never more than twelve, each new file sent once, a CI line every 20 done, and the summary", async () => {
    // Five are in the bucket from an earlier publish.
    for (const key of sent(files.slice(0, 5)))
      objects.set(`one/${key}`, { body: "x", etag: '"0"' });
    (buildBundle as jest.Mock).mockReturnValueOnce({
      files,
      hermesVersion: 96,
    });
    const seen = slowly(() => 5);
    const { isTTY } = process.stdout;
    try {
      Object.assign(process.stdout, { isTTY: false });
      await publish(options("one", "task-1"));
    } finally {
      Object.assign(process.stdout, { isTTY });
    }

    expect(seen.most).toBe(12);
    expect(seen.puts.sort()).toEqual(sent(files.slice(5)).sort());
    expect(
      written()
        .filter((line) => line.startsWith("ios: uploading"))
        .map((line) => line.split(" (")[0]),
    ).toEqual(["ios: uploading 20/45", "ios: uploading 40/45"]);
    expect(written()).toContainEqual(
      expect.stringMatching(
        /^ios: uploading 20\/45 \(2\.0\/4\.5 MB\) assets\//,
      ),
    );
    expect(written()).toContain(
      "ios: 45 files, 40 new, 5 already in the bucket\n",
    );
  });

  test("after a failure no new file starts, and the ones on the way finish before it throws", async () => {
    const [bad] = sent([files[1]]);
    (buildBundle as jest.Mock).mockReturnValueOnce({
      files,
      hermesVersion: 96,
    });
    // The refused file answers at once, while the eleven beside it are still on their way.
    const seen = slowly((key) => (key === bad ? 0 : 20), bad);
    let openWhenThrown = -1;
    const failed = publish(options("one", "task-1")).catch((error) => {
      openWhenThrown = seen.open;
      throw error;
    });

    await expect(failed).rejects.toThrow(`S3 403 for ${bad}`);
    expect(openWhenThrown).toBe(0);
    expect([...seen.asked].sort()).toEqual(sent(files.slice(0, 12)).sort());
    expect(objects.has("one/index/ios/version-1.0.0.json")).toBe(false);
  });
});

describe("where it builds", () => {
  const mocked = <T extends (...args: never[]) => unknown>(fn: T) =>
    fn as unknown as jest.Mock<ReturnType<T>, Parameters<T>>;
  const both = (extra: Partial<PublishOptions> = {}): PublishOptions => ({
    ...options("one", "task-1"),
    config: {
      version: "1.0.0",
      plugins: [
        [PLUGIN_NAME, { files: { www: { folder: "web", build: "make" } } }],
      ],
    },
    platforms: ["android", "ios"],
    ...extra,
  });

  test("--in-place: no copy, the sets built once for both platforms, everything in the project", async () => {
    await publish(both({ inPlace: true }));
    expect(prepareCopy).not.toHaveBeenCalled();
    expect(mocked(buildFileSets).mock.calls).toEqual([
      [
        "/app",
        expect.anything(),
        expect.objectContaining({ PREVIEW_PUBLISH: "1" }),
      ],
    ]);
    expect(mocked(buildBundle).mock.calls.map(([root]) => root)).toEqual([
      "/app",
      "/app",
    ]);
    expect(written().join("")).not.toContain("copy");
  });

  test("by default: one copy for both platforms, the sets built once in it, each export with its own platform, the fingerprint from the project", async () => {
    const work = temp("run");
    await publish(both({ work, entryFile: "src/main.tsx" }));

    const copy = join(work, "copy");
    expect(
      mocked(prepareCopy).mock.calls.map(([o]) => [o.dest, o.platform]),
    ).toEqual([[copy, "all"]]);
    expect(
      mocked(buildFileSets).mock.calls.map(([root, , env]) => [root, env]),
    ).toEqual([[join(copy, "app"), { COPY: "all" }]]);
    expect(mocked(buildBundle).mock.calls).toEqual([
      [
        join(copy, "app"),
        "android",
        {
          entryFile: join(copy, "app/src/main.tsx"),
          outDir: join(work, "android-out"),
          env: { COPY: "all", EAS_BUILD_PLATFORM: "android" },
        },
      ],
      [
        join(copy, "app"),
        "ios",
        {
          entryFile: join(copy, "app/src/main.tsx"),
          outDir: join(work, "ios-out"),
          env: { COPY: "all", EAS_BUILD_PLATFORM: "ios" },
        },
      ],
    ]);
    expect(mocked(fingerprint).mock.calls).toEqual([
      ["/app", "android"],
      ["/app", "ios"],
    ]);
    // Once both are published, out of the run folder.
    expect(mocked(removeInBackground).mock.calls).toEqual([
      [copy, `${work}-copy`],
    ]);
    const out = written();
    expect(
      out.indexOf("deleting the copy in the background\n"),
    ).toBeGreaterThan(
      out.indexOf("ios: published task-1 for build version-1.0.0\n"),
    );
  });

  test("one platform's copy is named after it, for its hooks", async () => {
    const work = temp("run");
    await publish(both({ work, platforms: ["ios"] }));
    expect(
      mocked(prepareCopy).mock.calls.map(([o]) => [o.dest, o.platform]),
    ).toEqual([[join(work, "copy"), "ios"]]);
  });

  test("both platforms export at once", async () => {
    let open = 0;
    let most = 0;
    const exportSlowly = async () => {
      most = Math.max(most, ++open);
      await new Promise((resolve) => setTimeout(resolve, 5));
      open--;
      return {
        files: [
          {
            absolutePath: mockBundle,
            path: "main.jsbundle",
            sha256: "a".repeat(64),
            size: 12,
          },
        ],
        hermesVersion: 96,
      };
    };
    mocked(buildBundle)
      .mockImplementationOnce(exportSlowly)
      .mockImplementationOnce(exportSlowly);
    await publish(both({ work: temp("run") }));
    expect(most).toBe(2);
  });

  test("--keep-copy keeps the copy and says where", async () => {
    const work = temp("run");
    await publish(both({ work, keepCopy: true }));
    expect(existsSync(join(work, "copy/app"))).toBe(true);
    expect(removeInBackground).not.toHaveBeenCalled();
    expect(written()).toContain(`kept the copy at ${join(work, "copy")}\n`);
  });

  test("a stop before anything is copied says nothing about a copy, with --keep-copy too", async () => {
    for (const keepCopy of [false, true]) {
      mocked(prepareCopy).mockImplementationOnce(() => {
        throw new Error("android: no lockfile");
      });
      await expect(
        publish(both({ work: temp("run"), keepCopy })),
      ).rejects.toThrow("android: no lockfile");
    }
    expect(written().join("")).not.toContain("copy");
  });

  test("an export that fails lets the other platform finish, then removes the copy and points at --keep-copy", async () => {
    const work = temp("run");
    mocked(buildBundle).mockImplementationOnce(() => {
      throw new Error("Command failed: node expo/bin/cli export:embed");
    });
    await expect(publish(both({ work }))).rejects.toThrow(
      "Command failed: node expo/bin/cli export:embed\nRun again with --keep-copy to look inside the copy.",
    );
    expect(existsSync(join(work, "copy"))).toBe(false);
    expect(written()).toContain(
      "ios: published task-1 for build version-1.0.0\n",
    );
    expect(written()).toContain("removed the copy\n");
    expect(removeInBackground).not.toHaveBeenCalled();
    expect(prepareCopy).toHaveBeenCalledTimes(1);
  });

  test("a failed upload removes the copy too, with no --keep-copy hint", async () => {
    const work = temp("run");
    global.fetch = jest.fn(
      async () => new Response("", { status: 403 }),
    ) as typeof fetch;
    const failed = publish(both({ work }));
    await expect(failed).rejects.toThrow("S3 403");
    await expect(failed).rejects.not.toThrow("--keep-copy");
    expect(existsSync(join(work, "copy"))).toBe(false);
    expect(removeInBackground).not.toHaveBeenCalled();
  });

  test("a stop before anything is copied has no --keep-copy hint", async () => {
    mocked(prepareCopy).mockImplementationOnce(() => {
      throw new Error("android: can't install with acme (acme.lock)");
    });
    const failed = publish(both({ work: temp("run") }));
    await expect(failed).rejects.toThrow(
      /^android: can't install with acme \(acme\.lock\)$/,
    );
    expect(buildBundle).not.toHaveBeenCalled();
  });
});

test("a file both platforms carry goes up once, counts as new once, and progress prints as lines", async () => {
  const shared = {
    absolutePath: mockBundle,
    path: "files/www/index.html",
    sha256: "c".repeat(64),
    size: 12,
  };
  const bundleOf = (sha: string) => ({
    files: [
      {
        absolutePath: mockBundle,
        path: "main.jsbundle",
        sha256: sha,
        size: 12,
      },
    ],
    hermesVersion: 96,
  });
  (buildBundle as jest.Mock)
    .mockReturnValueOnce(bundleOf("a".repeat(64)))
    .mockReturnValueOnce(bundleOf("b".repeat(64)));
  (readFileSets as jest.Mock).mockReturnValueOnce({ files: [shared] });
  const puts: string[] = [];
  global.fetch = jest.fn(async (input: string | URL, init?: RequestInit) => {
    if (init?.method === "PUT") puts.push(new URL(String(input)).pathname);
    return bucket(input, init);
  }) as typeof fetch;
  const { isTTY } = process.stdout;
  try {
    Object.assign(process.stdout, { isTTY: true });
    await publish({
      ...options("one", "task-1"),
      platforms: ["android", "ios"],
    });
  } finally {
    Object.assign(process.stdout, { isTTY });
  }

  expect(puts.filter((p) => p.endsWith("c".repeat(64)))).toHaveLength(1);
  const summaries = written().filter((line) => / files, /.test(line));
  expect(summaries.sort()).toEqual([
    "android: 2 files, 2 new, 0 already in the bucket\n",
    "ios: 2 files, 1 new, 1 already in the bucket\n",
  ]);
  // Two platforms on one terminal line would overwrite each other.
  expect(written().some((line) => line.startsWith("\r"))).toBe(false);
});

describe("unpublish one environment's copy", () => {
  const onBuild = (version: string, environment: string): PublishOptions => ({
    ...options("one", "feat-x"),
    config: { version },
    environment,
  });
  const ids = (version: string) =>
    (
      JSON.parse(
        objects.get(`one/index/ios/version-${version}.json`)?.body ??
          '{"previews":[]}',
      ).previews as { id: string }[]
    ).map((p) => p.id);

  beforeEach(async () => {
    await publish(onBuild("1.0.0", "development"));
    await publish(onBuild("2.0.0", "preview"));
    (process.stdout.write as jest.Mock).mockClear();
  });

  test("by environment, leaving the other build's copy listed", async () => {
    await unpublish(s3("one"), [{ id: "feat-x", environment: "development" }]);
    expect(ids("1.0.0")).toEqual([]);
    expect(ids("2.0.0")).toEqual(["feat-x"]);
    expect(written()).toEqual([
      "unpublished feat-x (environment development) from index/ios/version-1.0.0.json\n",
    ]);
    expect(groupPreviews(await readIndexes(s3("one")))).toMatchObject([
      { id: "feat-x", environment: "preview" },
    ]);
  });

  test("by build key", async () => {
    await unpublish(s3("one"), [{ id: "feat-x", key: "version-2.0.0" }]);
    expect(ids("1.0.0")).toEqual(["feat-x"]);
    expect(ids("2.0.0")).toEqual([]);
  });

  test("an environment with no copy only warns", async () => {
    const errors = jest
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);
    await unpublish(s3("one"), [{ id: "feat-x", environment: "staging" }]);
    expect(errors.mock.calls.map(([text]) => String(text))).toEqual([
      "warning: feat-x (environment staging) is not published. Run `preview list` to see the published ids.\n",
    ]);
    expect(ids("1.0.0")).toEqual(["feat-x"]);
    expect(ids("2.0.0")).toEqual(["feat-x"]);
  });

  test("a plain id still removes every copy", async () => {
    await unpublish(s3("one"), ["feat-x"]);
    expect(ids("1.0.0")).toEqual([]);
    expect(ids("2.0.0")).toEqual([]);
  });
});

test("a ticked row removes only the lists that row is on", async () => {
  await publish({ ...options("one", "feat-x"), config: { version: "1.0.0" } });
  await publish({ ...options("one", "feat-x"), config: { version: "2.0.0" } });
  const rows = groupPreviews(await readIndexes(s3("one")));
  expect(rows).toHaveLength(2);
  const older = rows.find((r) => r.listed[0].key === "version-1.0.0")!;
  await unpublish(s3("one"), [{ id: "feat-x", listed: older.listed }]);
  expect(
    groupPreviews(await readIndexes(s3("one"))).map((r) => r.listed),
  ).toEqual([[{ platform: "ios", key: "version-2.0.0" }]]);
});
