import type { IndexEntry } from "../layout.util";
import type { LocalPreview } from "../../../services/previews/local-previews.service";
import { previewItems } from "../preview-items.util";
import type { PreviewsState } from "../../../stores/previews/previews.store";

const entry = (id: string, revision = "r1"): IndexEntry => ({
  id,
  title: id,
  branch: id,
  commit: "c",
  author: "a",
  publishedAt: "2026-01-01",
  appVersion: "1",
  buildNumber: "1",
  compatibility: "appVersion",
  fingerprint: "f",
  revision,
  size: 1,
  changelog: "",
  manifest: `previews/ios/fp/${id}.json`,
});

const local = (id: string, key = "fp", revision = "r1"): LocalPreview => ({
  id,
  platform: "ios",
  key,
  revision,
  downloadedAt: "2026-01-02",
  entry: entry(id, revision),
});

const state = (patch: Partial<PreviewsState>): PreviewsState => ({
  loading: false,
  error: null,
  buildKey: "fp",
  remote: [],
  otherBuilds: [],
  compatibilityPolicy: "strict",
  buildVersion: null,
  local: [],
  downloading: {},
  partial: {},
  activeId: null,
  runningId: null,
  broken: [],
  ...patch,
});

const statuses = (s: PreviewsState) =>
  Object.fromEntries(previewItems(s).items.map((i) => [i.id, i.status]));

test("gives each preview its state", () => {
  expect(
    statuses(
      state({
        remote: [
          entry("new"),
          entry("same"),
          entry("newer", "r2"),
          entry("busy"),
        ],
        local: [local("same"), local("newer"), local("gone")],
        downloading: { busy: 0.5 },
      }),
    ),
  ).toEqual({
    new: "available",
    same: "downloaded",
    newer: "update-available",
    busy: "downloading",
    gone: "unpublished",
  });
});

test("does not call a download unpublished before the bucket has answered", () => {
  expect(statuses(state({ remote: null, local: [local("a")] }))).toEqual({
    a: "downloaded",
  });
});

test("puts downloads for another build apart, and marks the active one", () => {
  const { items, incompatible } = previewItems(
    state({
      remote: [entry("a")],
      local: [local("a"), local("old", "other")],
      activeId: "a",
      runningId: "a",
    }),
  );
  expect(items.map((i) => [i.id, i.active])).toEqual([["a", true]]);
  expect(incompatible.map((p) => p.id)).toEqual(["old"]);
});

test("a preview chosen but not running is not Active, and keeps its Broken status", () => {
  const { items } = previewItems(
    state({
      remote: [entry("a"), entry("b")],
      local: [local("a"), local("b")],
      activeId: "a",
      runningId: null,
      broken: ["a"],
    }),
  );
  expect(items.map((i) => [i.id, i.active, i.status])).toEqual([
    ["a", false, "broken"],
    ["b", false, "downloaded"],
  ]);
});

test("a preview that stopped before starting shows as broken", () => {
  expect(
    statuses(
      state({ remote: [entry("a")], local: [local("a")], broken: ["a"] }),
    ),
  ).toEqual({
    a: "broken",
  });
});

test("a broken preview with a newer revision offers Update", () => {
  expect(
    statuses(
      state({
        remote: [entry("a", "r2")],
        local: [local("a")],
        broken: ["a"],
      }),
    ),
  ).toEqual({
    a: "update-available",
  });
});

test.each([
  ["appVersion", "version-1.0.1", "version-1.0.0"],
  ["fingerprint", "fingerprint-new", "fingerprint-old"],
])(
  "in %s mode, downloads for another build key are incompatible",
  (_mode, current, old) => {
    const { items, incompatible } = previewItems(
      state({
        buildKey: current,
        remote: [],
        local: [local("now", current), local("before", old)],
      }),
    );
    expect(items.map((i) => i.id)).toEqual(["now"]);
    expect(incompatible.map((p) => p.id)).toEqual(["before"]);
  },
);

describe("a download that stopped partway", () => {
  const sized = (id: string, revision = "r1") => ({
    ...entry(id, revision),
    size: 200,
  });

  test("is paused, with its progress at the bytes on the device", () => {
    const [item] = previewItems(
      state({ remote: [sized("a")], partial: { a: 50 } }),
    ).items;
    expect([item.status, item.progress]).toEqual(["paused", 0.25]);
  });

  test("over a download of an older revision is paused too, so Resume finishes the update", () => {
    expect(
      statuses(
        state({
          remote: [sized("a", "r2")],
          local: [local("a")],
          partial: { a: 50 },
        }),
      ),
    ).toEqual({ a: "paused" });
  });

  test("is not paused once that revision is on the device, or while it downloads again", () => {
    expect(
      statuses(
        state({
          remote: [sized("done"), sized("busy")],
          local: [local("done")],
          partial: { done: 50, busy: 50 },
          downloading: { busy: 0.5 },
        }),
      ),
    ).toEqual({ done: "downloaded", busy: "downloading" });
  });
});

describe("other builds", () => {
  const other = (
    id: string,
    key: string,
    patch: Partial<IndexEntry> = {},
  ): IndexEntry => ({ ...entry(id), key, ...patch });
  const otherLocal = (
    id: string,
    key: string,
    e: IndexEntry,
  ): LocalPreview => ({
    ...local(id, key),
    folder: `${id}~${key}`,
    entry: e,
  });
  const v = (appVersion: string, buildNumber = "1") => ({
    appVersion,
    buildNumber,
  });

  test("one item per id and key, newest first, under Other builds", () => {
    const { items, sections, incompatible } = previewItems(
      state({
        buildKey: "fingerprint-mine",
        compatibilityPolicy: "any",
        remote: [entry("feat-x")],
        otherBuilds: [
          other("feat-x", "fingerprint-dev", {
            publishedAt: "2026-01-02",
            environment: "development",
          }),
          other("feat-x", "fingerprint-prev", {
            publishedAt: "2026-01-03",
            environment: "preview",
          }),
        ],
      }),
    );
    expect(items.map((i) => [i.folder, i.otherBuild])).toEqual([
      ["feat-x", false],
    ]);
    expect(incompatible).toEqual([]);
    expect(sections.map((s) => [s.kind, s.allowed])).toEqual([["other", true]]);
    expect(
      sections[0].items.map((i) => [i.folder, i.entry.environment, i.allowed]),
    ).toEqual([
      ["feat-x~fingerprint-prev", "preview", true],
      ["feat-x~fingerprint-dev", "development", true],
    ]);
  });

  test("tracks downloads, running and crashes per id and key", () => {
    const theirs = other("a", "fingerprint-dev");
    const { items, sections } = previewItems(
      state({
        buildKey: "fingerprint-mine",
        compatibilityPolicy: "any",
        remote: [entry("a")],
        otherBuilds: [theirs],
        local: [
          local("a", "fingerprint-mine"),
          {
            ...otherLocal("a", "fingerprint-dev", theirs),
            crash: { message: "boom", at: "t" },
          },
        ],
        runningId: "a~fingerprint-dev",
      }),
    );
    expect(items[0]).toMatchObject({ status: "downloaded", active: false });
    expect(sections[0].items[0]).toMatchObject({
      folder: "a~fingerprint-dev",
      status: "crashed",
      crash: "boom",
      active: true,
    });
  });

  test("an unpublished download of another build stays runnable", () => {
    const gone = other("b", "fingerprint-dev");
    const { sections } = previewItems(
      state({
        buildKey: "fingerprint-mine",
        compatibilityPolicy: "any",
        local: [otherLocal("b", "fingerprint-dev", gone)],
      }),
    );
    expect(sections[0].items[0]).toMatchObject({
      status: "unpublished",
      allowed: true,
      listed: false,
    });
  });

  test("strict keeps other builds' downloads delete-only, as before", () => {
    const { sections, incompatible } = previewItems(
      state({
        buildKey: "fingerprint-mine",
        compatibilityPolicy: "strict",
        local: [otherLocal("b", "fingerprint-dev", other("b", "x"))],
      }),
    );
    expect(sections).toEqual([]);
    expect(incompatible.map((p) => p.id)).toEqual(["b"]);
  });

  test.each([
    ["fingerprint-mine", "fingerprint-"],
    ["version-1.2.0", "version-"],
  ])(
    "newer compares the app version in each entry, whatever the key (%s)",
    (buildKey, prefix) => {
      const { sections } = previewItems(
        state({
          buildKey,
          compatibilityPolicy: "newer",
          buildVersion: v("1.2.0", "5"),
          otherBuilds: [
            other("same", `${prefix}same`, v("1.2.0", "5")),
            other("n", `${prefix}n`, v("1.10.0")),
            other("o", `${prefix}o`, v("1.1.9", "99")),
          ],
          local: [
            otherLocal("old", `${prefix}old`, other("old", "x", v("1.0.0"))),
          ],
        }),
      );
      expect(
        sections.map((s) => [
          s.kind,
          s.allowed,
          s.items.map((i) => i.id).sort(),
        ]),
      ).toEqual([
        ["other", true, ["n", "same"]],
        ["older", false, ["o", "old"]],
      ]);
      expect(sections[1].items.every((i) => !i.allowed)).toBe(true);
    },
  );

  test("any runs older ones too", () => {
    const { sections } = previewItems(
      state({
        buildKey: "version-1.2.0",
        compatibilityPolicy: "any",
        buildVersion: v("1.2.0"),
        otherBuilds: [other("o", "version-1.0.0", v("1.0.0"))],
      }),
    );
    expect(sections.map((s) => s.kind)).toEqual(["other"]);
  });
});
