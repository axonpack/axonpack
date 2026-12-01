import {
  IndexEntry,
  Platform,
  PlatformIndex,
} from "../../previews/layout.util";
import {
  groupPreviews,
  listJson,
  listText,
  listedText,
  tableLines,
} from "../list.util";

const NOW = Date.parse("2026-11-30T12:00:00.000Z");

const entry = (
  id: string,
  publishedAt: string,
  extra: Partial<IndexEntry> = {},
): IndexEntry => ({
  id,
  title: id,
  branch: id,
  commit: "abc1234",
  author: "Dev",
  publishedAt,
  appVersion: "1.0.0",
  buildNumber: "1",
  compatibility: "appVersion",
  fingerprint: "fp",
  revision: `r-${id}`,
  size: 10,
  changelog: "",
  manifest: `previews/x/${id}.json`,
  ...extra,
});

const index = (
  platform: Platform,
  key: string,
  previews: IndexEntry[],
): PlatformIndex => ({
  schema: 1,
  platform,
  key,
  compatibility: "appVersion",
  updatedAt: "t",
  previews,
});

const indexes = [
  index("ios", "version-1.0.0", [
    entry("task-1", "2026-11-30T10:00:00.000Z", { title: "Login fix v2" }),
  ]),
  index("android", "version-1.0.0", [
    entry("task-2", "2026-11-30T11:55:00.000Z", {
      title: "Checkout",
      environment: "preview",
      author: "Ana",
    }),
    // The same publish run as the iOS one: one row for both platforms.
    entry("task-1", "2026-11-30T10:00:00.000Z", { title: "Login fix v2" }),
  ]),
  index("android", "version-0.9.0", [
    entry("task-1", "2026-11-20T10:00:00.000Z"),
  ]),
];

test("one row per published copy, newest first: a run's platforms share it, an older build's copy doesn't", () => {
  const rows = groupPreviews(indexes);
  expect(rows.map((r) => r.id)).toEqual(["task-2", "task-1", "task-1"]);
  expect(rows[1]).toEqual({
    id: "task-1",
    title: "Login fix v2",
    branch: "task-1",
    author: "Dev",
    publishedAt: "2026-11-30T10:00:00.000Z",
    listed: [
      { platform: "android", key: "version-1.0.0" },
      { platform: "ios", key: "version-1.0.0" },
    ],
  });
  expect(listedText(rows[1].listed)).toBe("android+ios version-1.0.0");
  expect(rows[2]).toMatchObject({
    publishedAt: "2026-11-20T10:00:00.000Z",
    listed: [{ platform: "android", key: "version-0.9.0" }],
  });
});

test("the table: title first, the id, when last published, then the rest", () => {
  // Branch and author give way, and then the exact time, so LISTED is whole.
  expect(tableLines(groupPreviews(indexes), NOW, { width: 72 })).toEqual([
    "TITLE         ID      PUBLISHED      ENV      LISTED",
    "Checkout      task-2  5 minutes ago  preview  android version-1.0.0",
    "Login fix v2  task-1  2 hours ago             android+ios version-1.0.0",
    "task-1        task-1  10 days ago             android version-0.9.0",
  ]);
  // With room, every column and the exact time.
  expect(tableLines(groupPreviews(indexes), NOW, { width: 200 })).toEqual([
    "TITLE         ID      PUBLISHED                         ENV      BRANCH  AUTHOR  LISTED",
    "Checkout      task-2  5 minutes ago, 2026-11-30T11:55Z  preview  task-2  Ana     android version-1.0.0",
    "Login fix v2  task-1  2 hours ago, 2026-11-30T10:00Z             task-1  Dev     android+ios version-1.0.0",
    "task-1        task-1  10 days ago, 2026-11-20T10:00Z             task-1  Dev     android version-0.9.0",
  ]);
  const one = groupPreviews([indexes[0]]);
  expect(tableLines(one, NOW)).toEqual([
    "TITLE         ID      PUBLISHED                       BRANCH  AUTHOR  LISTED",
    "Login fix v2  task-1  2 hours ago, 2026-11-30T10:00Z  task-1  Dev     ios version-1.0.0",
  ]);
});

test("rows fit 100 columns; the title is cut with an ellipsis, the id never", () => {
  const long = groupPreviews([
    index("ios", "fingerprint-0123456789abcdef", [
      entry(
        "CAM-5074-cam-improvement-bm-calibration",
        "2026-11-29T12:00:00.000Z",
        {
          title:
            "BM calibration uses the same check rules in the nurse app as on the web",
          environment: "development",
          author: "Md Asadujjaman",
        },
      ),
    ]),
  ]);
  const lines = tableLines(long, NOW);
  for (const line of lines) expect(line.length).toBeLessThanOrEqual(100);
  expect(lines[1]).toContain("CAM-5074-cam-improvement-bm-calibration");
  expect(lines[1]).toMatch(/^BM calibration.*… /);
  // Too tight for the exact time as well, so only the relative one shows.
  expect(lines[1]).toContain("  1 day ago  ");
  expect(lines[1]).not.toContain("2026-11-29");
  // The picker's narrow form has the relative time only.
  const narrow = tableLines(long, NOW, { width: 94, wide: false });
  expect(narrow[1]).toContain("1 day ago ");
  expect(narrow[1]).not.toContain("2026-11-29");
  for (const line of narrow) expect(line.length).toBeLessThanOrEqual(94);
});

test("the count line and the unpublish hint, or the empty message", () => {
  const text = listText(groupPreviews(indexes), [], NOW);
  expect(text).toMatch(
    /\n\n3 previews\. Remove one with `preview unpublish <id>`, or run it with no id to pick\.\n$/,
  );
  expect(listText([], [], NOW)).toBe("No previews are published.\n");
});

test("--all adds the build lists with no previews", () => {
  const empty = [index("ios", "version-0.8.0", [])];
  expect(listText([], empty, NOW)).toBe(
    "No previews are published.\n\nBuilds with no previews\n  ios     version-0.8.0\n",
  );
  expect(listJson([], empty)).toBe(
    '{"platform":"ios","key":"version-0.8.0","empty":true}\n',
  );
});

test("--json is one line per preview, with the exact time and full keys", () => {
  const lines = listJson(groupPreviews(indexes), [])
    .trimEnd()
    .split("\n")
    .map((l) => JSON.parse(l));
  expect(lines.map((l) => l.id)).toEqual(["task-2", "task-1", "task-1"]);
  expect(lines[0]).toEqual({
    id: "task-2",
    title: "Checkout",
    environment: "preview",
    branch: "task-2",
    author: "Ana",
    publishedAt: "2026-11-30T11:55:00.000Z",
    listed: [{ platform: "android", key: "version-1.0.0" }],
  });
  expect(listJson([], [])).toBe("");
});

describe("one id published for two builds and environments", () => {
  const id =
    "CAM-5097-cam-mobile-bm-calibration-calibration-pending-on-every-insulin-dose";
  const both = groupPreviews([
    index("ios", "fingerprint-dev0000000", [
      entry(id, "2026-11-30T09:00:00.000Z", { environment: "development" }),
    ]),
    index("android", "fingerprint-dev0000000", [
      entry(id, "2026-11-30T09:05:00.000Z", { environment: "development" }),
    ]),
    index("ios", "fingerprint-prev000000", [
      entry(id, "2026-11-30T11:00:00.000Z", { environment: "preview" }),
    ]),
  ]);

  test("is one row per copy, each with its own builds and time", () => {
    expect(
      both.map((r) => [r.environment, r.publishedAt, listedText(r.listed)]),
    ).toEqual([
      ["preview", "2026-11-30T11:00:00.000Z", "ios fingerprint-prev0000"],
      [
        "development",
        "2026-11-30T09:05:00.000Z",
        "android fingerprint-dev00000",
      ],
      ["development", "2026-11-30T09:00:00.000Z", "ios fingerprint-dev00000"],
    ]);
    expect(
      listJson(both, [])
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line).environment),
    ).toEqual(["preview", "development", "development"]);
  });

  test("a long id moves to the end, so PUBLISHED and ENV stay in view", () => {
    const lines = tableLines(both, NOW, { width: 120 });
    expect(lines[0]).toMatch(/PUBLISHED +ENV +LISTED +ID$/);
    expect(lines[1]).toContain("  preview  ");
    expect(lines[2]).toContain("  development  ");
    expect(lines[1].endsWith(id)).toBe(true);
    // The picker can't wrap, so its lines are cut to the width.
    const picker = tableLines(both, NOW, {
      width: 80,
      wide: false,
      clip: true,
    });
    for (const line of picker) expect(line.length).toBeLessThanOrEqual(80);
    expect(picker[2]).toContain("development");
  });

  test("a short id keeps its place", () => {
    const short = groupPreviews([
      index("ios", "version-1.0.0", [
        entry("feat-x", "2026-11-30T09:00:00.000Z", {
          environment: "development",
        }),
        entry("feat-y", "2026-11-30T09:00:00.000Z", { environment: "preview" }),
      ]),
    ]);
    expect(tableLines(short, NOW, { width: 60 })[0]).toMatch(/^TITLE +ID +/);
  });
});
