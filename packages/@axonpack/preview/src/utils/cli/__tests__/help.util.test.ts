import { parseArgs } from "node:util";

import { HELP } from "../../../constants/cli/help.const";
import { argvError, helpFor } from "../help.util";

const COMMANDS = ["publish", "list", "unpublish", "prune", "start"] as const;

test.each([
  [[], false, HELP.main],
  [[], true, HELP.main],
  [["help"], false, HELP.main],
  ...COMMANDS.flatMap((c) => [
    [[c], true, HELP[c]],
    [["help", c], false, HELP[c]],
  ]),
] as [string[], boolean, string][])(
  "%j with --help %s prints its help",
  (words, asked, help) => {
    expect(helpFor(words, asked)).toBe(help);
  },
);

test("a command without --help runs", () => {
  for (const c of COMMANDS) expect(helpFor([c], false)).toBeNull();
});

test("an unknown command names itself and points at --help", () => {
  for (const words of [["nope"], ["help", "nope"]])
    expect(() => helpFor(words, true)).toThrow(
      'Unknown command "nope". Run `preview --help` to see the commands.',
    );
});

test("the main help lists every command and how to start", () => {
  for (const c of COMMANDS)
    expect(HELP.main).toMatch(new RegExp(`\\n  ${c}\\b`));
  expect(HELP.main).toContain("Getting started");
  expect(HELP.main).toContain("Run `preview <command> --help` for details.");
});

test.each(Object.entries(HELP))(
  "%s says what it does and fits in 100 columns",
  (name, text) => {
    expect(text.split("\n")[0]).toMatch(/^preview.*: \S/);
    if (name !== "main") {
      expect(text).toContain("\nUsage\n  preview ");
      expect(text).toMatch(/\nExamples\n {2}preview /);
    }
    for (const line of text.split("\n"))
      expect(line.length).toBeLessThanOrEqual(100);
  },
);

test("the bucket commands' help names every bucket variable", () => {
  for (const c of ["publish", "list", "unpublish", "prune"] as const)
    for (const name of [
      "PREVIEW_S3_URL",
      "PREVIEW_S3_ACCESS_KEY_ID",
      "PREVIEW_S3_SECRET_ACCESS_KEY",
      "PREVIEW_S3_REGION",
    ])
      expect(HELP[c]).toContain(name);
  expect(HELP.start).toContain("Needs no bucket settings");
});

test("publish says how it works, and that --in-place still builds the file sets", () => {
  expect(HELP.publish).toContain("\nHow it works\n");
  expect(HELP.publish).toContain("EAS_BUILD_PLATFORM=all");
  expect(HELP.publish).toContain(
    "each file set's own build command still runs",
  );
});

test("each command's help lists every option it takes", () => {
  const options: Record<(typeof COMMANDS)[number], string[]> = {
    publish: [
      "id",
      "title",
      "platform",
      "base",
      "changelog",
      "changelog-file",
      "entry-file",
      "compatibility",
      "environment",
      "in-place",
      "keep-copy",
      "project",
    ],
    list: ["platform", "key", "current", "json", "all", "project"],
    unpublish: ["project"],
    prune: ["project"],
    start: ["title", "ports", "project"],
  };
  for (const c of COMMANDS)
    for (const option of options[c])
      expect(HELP[c]).toMatch(new RegExp(`\\n {2}--${option}\\b`));
});

test("unpublish's help lists the picker's keys, --yes and what happens without a terminal", () => {
  for (const words of [
    "up/down",
    "space",
    "tick all",
    "enter",
    "esc or ctrl-c",
    "-y, --yes",
    "Without a terminal",
    "preview list",
    "the row under the cursor",
    "130 left the checklist with ctrl-c",
  ])
    expect(HELP.unpublish).toContain(words);
});

test("list's help says --current can be slow with fingerprints", () => {
  expect(HELP.list).toContain("fingerprint compatibility");
  expect(HELP.list).toContain("JSON lines");
});

test("a bad flag is one sentence that points at the command's help", () => {
  const parse = (args: string[]) => {
    try {
      parseArgs({
        args,
        allowPositionals: true,
        options: { id: { type: "string" } },
      });
    } catch (error) {
      return argvError(error, args[0]);
    }
    return null;
  };
  expect(parse(["publish", "--nope"])).toBe(
    "Unknown option '--nope'. Run `preview publish --help` to see the options.",
  );
  expect(parse(["publish", "--id"])).toBe(
    "Option '--id <value>' argument missing. Run `preview publish --help` to see the options.",
  );
  expect(parse(["--nope"])).toBe(
    "Unknown option '--nope'. Run `preview --help` to see the options.",
  );
  expect(argvError(new Error("other"), "publish")).toBeNull();
});
