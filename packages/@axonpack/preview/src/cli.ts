#!/usr/bin/env node
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import {
  PLATFORMS,
  Platform,
  compatibilityKey,
} from "./utils/previews/layout.util";
import {
  type UnpublishTarget,
  prune,
  publish,
  unpublish,
} from "./services/publish/commands.service";
import { applyEasEnv } from "./services/publish/eas-env.service";
import { readIndexes } from "./services/publish/list.service";
import {
  TABLE_WIDTH,
  groupPreviews,
  listJson,
  listText,
  tableLines,
} from "./utils/publish/list.util";
import {
  confirm,
  pickRows,
  requireTerminal,
} from "./services/cli/pick.service";
import {
  DEFAULT_PORT_RANGE,
  DEFAULT_REGISTRY_PORT,
} from "./constants/dev-preview-servers/dev-preview-servers.const";
import { readConfig } from "./services/cli/config.service";
import {
  createRegistry,
  thisMachine,
} from "./services/registry/registry.service";
import { start } from "./services/start/start.service";
import { askTitle } from "./services/cli/title.service";
import { previewTitle } from "./utils/previews/preview-title.util";
import {
  appVersionOf,
  compatibilityOf,
  resolveCompatibility,
} from "./utils/config/expo-config.util";
import { argvError, helpFor, unknownCommand } from "./utils/cli/help.util";
import {
  appConfig,
  changelogSince,
  defaultBase,
  fingerprint,
  gitInfo,
  gitTopLevel,
} from "./services/cli/project.service";

function platformsOf(value: string | undefined, command: string): Platform[] {
  const platforms = value === "all" ? PLATFORMS : [value as Platform];
  if (!platforms.every((p) => PLATFORMS.includes(p)))
    throw new Error(
      `--platform must be android, ios or all. Run \`preview ${command} --help\`.`,
    );
  return platforms;
}

async function main() {
  // Everything after `--` goes to `expo start` untouched.
  const argv = process.argv.slice(2);
  const dash = argv.indexOf("--");
  const passThrough = dash >= 0 ? argv.slice(dash + 1) : [];
  const args = dash >= 0 ? argv.slice(0, dash) : argv;
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        id: { type: "string" },
        title: { type: "string" },
        platform: { type: "string", default: "all" },
        base: { type: "string" },
        changelog: { type: "string" },
        "changelog-file": { type: "string" },
        "entry-file": { type: "string" },
        compatibility: { type: "string" },
        environment: { type: "string" },
        "in-place": { type: "boolean" },
        "keep-copy": { type: "boolean" },
        project: { type: "string" },
        port: { type: "string" },
        ports: { type: "string" },
        key: { type: "string" },
        current: { type: "boolean" },
        json: { type: "boolean" },
        all: { type: "boolean" },
        yes: { type: "boolean", short: "y" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    const command = args.find((word) => !word.startsWith("-"));
    throw new Error(argvError(error, command) ?? String(error));
  }
  const { values, positionals } = parsed;
  const help = helpFor(positionals, values.help ?? false);
  if (help !== null) {
    process.stdout.write(`${help}\n`);
    return;
  }
  const [command, ...rest] = positionals;
  const projectRoot = resolve(values.project ?? process.cwd());
  // Only the bucket commands need the publish settings. Everything goes under the app's slug, so
  // apps that share a bucket keep apart.
  const s3 = (config = appConfig(projectRoot)) => ({
    ...readConfig(projectRoot),
    slug: config.slug,
  });

  if (command === "publish") {
    // The copies, the export output and the EAS file variables, all deleted at the end.
    const work = mkdtempSync(join(tmpdir(), "preview-publish-"));
    const keepCopy = values["keep-copy"] ?? false;
    const removeWork = () => {
      if (!keepCopy) rmSync(work, { recursive: true, force: true });
    };
    process.once("SIGINT", () => {
      removeWork();
      process.exit(130);
    });
    try {
      // Before anything reads the app config: the config, fingerprint and export must all see the
      // same variables a build in that environment saw, or the key would not match.
      if (values.environment)
        applyEasEnv(projectRoot, values.environment, join(work, "env"));
      const git = gitInfo(projectRoot, { id: values.id });
      const id = values.id ?? git.branch;
      if (!id)
        throw new Error(
          "No git branch to name the preview after. Pass --id, e.g. --id task-1.",
        );
      const platforms = platformsOf(values.platform, "publish");
      const changelog =
        values.changelog ??
        (values["changelog-file"]
          ? readFileSync(resolve(values["changelog-file"]), "utf8").trim()
          : changelogSince(
              projectRoot,
              values.base ?? defaultBase(projectRoot),
            ));
      const config = appConfig(projectRoot);
      const { compatibility, warnings } = resolveCompatibility(
        compatibilityOf(config),
        values.compatibility,
      );
      for (const warning of warnings)
        process.stderr.write(`warning: ${warning}\n`);
      await publish({
        projectRoot,
        config,
        compatibility,
        s3: s3(config),
        platforms,
        id,
        title: await askTitle({
          given: values.title,
          fallback: previewTitle(id),
        }),
        ...git,
        changelog,
        entryFile: values["entry-file"],
        environment: values.environment,
        work,
        inPlace: values["in-place"],
        keepCopy,
      });
    } finally {
      removeWork();
    }
  } else if (command === "list") {
    const platforms = platformsOf(values.platform, "list");
    if (values.key && values.current)
      throw new Error(
        "--key and --current don't go together. Run `preview list --help`.",
      );
    // The key each platform's build of this project has, made as publish makes it.
    const current: Partial<Record<Platform, string>> = {};
    if (values.current) {
      const config = appConfig(projectRoot);
      const compatibility = compatibilityOf(config);
      for (const p of platforms)
        current[p] = compatibilityKey(
          compatibility,
          compatibility === "appVersion"
            ? appVersionOf(config, p)
            : await fingerprint(projectRoot, p),
        );
    }
    const indexes = (await readIndexes(s3())).filter(
      (i) =>
        platforms.includes(i.platform) &&
        (!values.key || i.key === values.key) &&
        (!values.current || current[i.platform] === i.key),
    );
    const previews = groupPreviews(indexes);
    const empty = values.all
      ? indexes.filter((i) => i.previews.length === 0)
      : [];
    process.stdout.write(
      values.json
        ? listJson(previews, empty)
        : listText(
            previews,
            empty,
            Date.now(),
            process.stdout.columns || TABLE_WIDTH,
          ),
    );
  } else if (command === "unpublish") {
    // `--environment none` picks the copies published without one.
    const environment =
      values.environment === "none" ? null : values.environment;
    let targets: UnpublishTarget[] = rest.map((id) => ({
      id,
      ...(environment !== undefined && { environment }),
      ...(values.key && { key: values.key }),
    }));
    if ((environment !== undefined || values.key) && rest.length === 0)
      throw new Error(
        "--environment and --key need an id. Run `preview unpublish --help`.",
      );
    if (targets.length === 0) {
      requireTerminal();
      const previews = groupPreviews(await readIndexes(s3()));
      if (previews.length === 0) {
        process.stdout.write("No previews are published.\n");
        return;
      }
      // Room for the picker's cursor and box in front of each row.
      const width = (process.stdout.columns || TABLE_WIDTH) - 6;
      const picked = await pickRows(
        tableLines(previews, Date.now(), { width, wide: false, clip: true }),
      );
      if (!Array.isArray(picked)) {
        process.stdout.write("Cancelled, nothing was unpublished.\n");
        // Ctrl-C exits as it does during publish.
        if (picked === "interrupt") process.exit(130);
        return;
      }
      // A row is one published copy, so only the lists it is on lose the id.
      targets = picked.map((i) => ({
        id: previews[i].id,
        environment: previews[i].environment ?? null,
        listed: previews[i].listed,
      }));
      const what =
        targets.length === 1
          ? targets[0].id
          : `these ${targets.length} previews`;
      if (!values.yes && !(await confirm(`Unpublish ${what}?`))) {
        process.stdout.write("Nothing was unpublished.\n");
        return;
      }
    }
    await unpublish(s3(), targets);
  } else if (command === "prune") {
    await prune(s3());
  } else if (command === "start") {
    const [from, to] = (
      values.ports ?? `${DEFAULT_PORT_RANGE[0]}-${DEFAULT_PORT_RANGE[1]}`
    )
      .split("-")
      .map(Number);
    if (!from || !to || from > to)
      throw new Error(
        "--ports must look like 8081-8099. Run `preview start --help`.",
      );
    const config = appConfig(projectRoot);
    const branch = gitInfo(projectRoot).branch;
    const title = await askTitle({
      given: values.title,
      // Empty lets the announcement fall back to the app's name.
      fallback: branch ? previewTitle(branch) : "",
    });
    await start({
      projectRoot,
      config,
      branch,
      title,
      worktree: gitTopLevel(projectRoot) ?? projectRoot,
      ports: [from, to],
      registryPort: DEFAULT_REGISTRY_PORT,
      expoArgs: passThrough,
      bin: process.argv[1],
    });
  } else if (command === "registry") {
    // Started by `preview start` when none is running, or an older one is; exits once no server is
    // left.
    const port = Number(values.port ?? DEFAULT_REGISTRY_PORT);
    const { server } = createRegistry({
      machine: thisMachine(),
      onIdle: () => process.exit(0),
    });
    server.listen(port);
  } else {
    throw new Error(unknownCommand(command));
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `preview: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exit(1);
});
