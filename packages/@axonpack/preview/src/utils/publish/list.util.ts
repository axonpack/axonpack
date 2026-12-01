import { timeAgo } from "../preview-list/time-ago.util";
import { Platform, PlatformIndex, shortKey } from "../previews/layout.util";

/**
 * One preview id and EAS environment, however many build lists carry it. The same id built with
 * two environments (one branch, two pull requests) is two rows, each with its own builds.
 */
export type ListedPreview = {
  id: string;
  title: string;
  environment?: string;
  branch: string;
  author: string;
  /** The newest of its entries with this environment. The other fields come from that entry too. */
  publishedAt: string;
  listed: { platform: Platform; key: string }[];
};

export const TABLE_WIDTH = 100;

const AGO = {
  now: "just now",
  minute: "1 minute ago",
  minutes: "{n} minutes ago",
  hour: "1 hour ago",
  hours: "{n} hours ago",
  day: "1 day ago",
  days: "{n} days ago",
};

export function groupPreviews(indexes: PlatformIndex[]): ListedPreview[] {
  const byId = new Map<string, ListedPreview>();
  for (const index of indexes)
    for (const entry of index.previews) {
      const where = { platform: index.platform, key: index.key };
      const group = `${entry.id}\n${entry.environment ?? ""}`;
      const seen = byId.get(group);
      const listed = [...(seen?.listed ?? []), where];
      const { id, title, environment, branch, author, publishedAt } =
        !seen || entry.publishedAt > seen.publishedAt ? entry : seen;
      byId.set(group, {
        id,
        title,
        ...(environment && { environment }),
        branch,
        author,
        publishedAt,
        listed,
      });
    }
  return [...byId.values()]
    .map((p) => ({
      ...p,
      listed: p.listed.sort(
        (a, b) =>
          a.platform.localeCompare(b.platform) || a.key.localeCompare(b.key),
      ),
    }))
    .sort(
      (a, b) =>
        b.publishedAt.localeCompare(a.publishedAt) ||
        a.id.localeCompare(b.id) ||
        (a.environment ?? "").localeCompare(b.environment ?? ""),
    );
}

/** "android+ios version-1.0.0", one group per build key. */
export function listedText(listed: ListedPreview["listed"]): string {
  const byKey = new Map<string, Platform[]>();
  for (const { platform, key } of listed)
    byKey.set(key, [...(byKey.get(key) ?? []), platform]);
  return [...byKey]
    .map(([key, platforms]) => `${platforms.join("+")} ${shortKey(key)}`)
    .join(", ");
}

/** "2 hours ago", and with `wide` "2 hours ago, 2026-11-30T10:00Z": minutes tell publishes apart. */
const published = (iso: string, now: number, wide: boolean) => {
  const ago = timeAgo(iso, now, AGO);
  const minutes = /^\d{4}-\d\d-\d\dT\d\d:\d\d/.exec(iso)?.[0];
  return wide && minutes ? `${ago}, ${minutes}Z` : ago;
};

const cut = (text: string, width: number) =>
  text.length > width ? `${text.slice(0, width - 1)}…` : text;

const GAP = 2;
// What gives way, in turn, when a row is too wide. Branch and author shrink to 10 characters,
// then go (the branch is usually the id, and --json has both). Then the title
// and LISTED are cut, and `tableLines` first tries without the exact time. ENV goes last, since
// it is what tells two rows of one id apart. Id and time never shrink, so
// the id can always be copied into `preview unpublish`. When that still doesn't fit, or ENV had to
// go, `tableLines` moves the id to the end of the line.
const SHRINK: [columns: number[], min: number][] = [
  [[4, 5], 10],
  [[4], 0],
  [[5], 0],
  [[0], 16],
  [[6], 8],
  [[0], 8],
  [[3], 0],
];

// From this step on the title or LISTED would be cut, which matters more than the exact time.
const SQUEEZED = 3;

/**
 * The header and one line per preview in columns that fit `width`: title first, the id, when it
 * was last published, then the rest. `wide` adds the exact time to the relative one, while it
 * leaves room for the title and LISTED. A long id (over a third of the width) that would push ENV
 * out, or the line past the width, moves to the end instead, so PUBLISHED and ENV stay on screen. It is never cut
 * there, so it can still be copied, unless `clip` (the picker, whose lines can't wrap).
 */
export function tableLines(
  previews: ListedPreview[],
  now: number,
  {
    width = TABLE_WIDTH,
    wide = true,
    clip = false,
  }: { width?: number; wide?: boolean; clip?: boolean } = {},
): string[] {
  const pick = (idLast: boolean) => {
    const table = layout(previews, now, width, wide, idLast);
    return wide && table.squeezed
      ? layout(previews, now, width, false, idLast)
      : table;
  };
  const inPlace = pick(false);
  // Only a long id is worth moving: in a narrow terminal with short ids it would only wrap too.
  const longId = previews.some((p) => p.id.length > width / 3);
  const table = inPlace.crowded && longId ? pick(true) : inPlace;
  return clip
    ? table.lines.map((line) => line.slice(0, width).trimEnd())
    : table.lines;
}

const ID = 1;
const ENV = 3;

function layout(
  previews: ListedPreview[],
  now: number,
  width: number,
  wide: boolean,
  idLast: boolean,
) {
  const header = [
    "TITLE",
    "ID",
    "PUBLISHED",
    "ENV",
    "BRANCH",
    "AUTHOR",
    "LISTED",
  ];
  const rows = previews.map((p) => [
    p.title,
    p.id,
    published(p.publishedAt, now, wide),
    p.environment ?? "",
    p.branch,
    p.author,
    listedText(p.listed),
  ]);
  const widths = header.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => r[i].length)),
  );
  // Previews published without --environment have none, so the column would be blank.
  const hasEnv = rows.some((r) => r[ENV]);
  if (!hasEnv) widths[ENV] = 0;
  // At the end the id takes what it needs, so the other columns share the width without it.
  const total = () =>
    widths.reduce(
      (sum, w, i) => sum + (idLast && i === ID ? 0 : w && w + GAP),
      0,
    ) - GAP;
  let squeezed = false;
  for (const [step, [columns, min]] of SHRINK.entries())
    while (total() > width) {
      squeezed ||= step >= SQUEEZED;
      const widest = columns.reduce((a, b) => (widths[b] > widths[a] ? b : a));
      if (widths[widest] <= min) break;
      // A minimum of 0 means the column goes whole, not one character at a time.
      widths[widest] = min === 0 ? 0 : widths[widest] - 1;
    }
  const crowded = total() > width || (hasEnv && widths[ENV] === 0);
  const order = idLast ? [0, 2, 3, 4, 5, 6, ID] : header.map((_, i) => i);
  const lines = [header, ...rows].map((cells) =>
    order
      .map((i) =>
        idLast && i === ID
          ? cells[i]
          : widths[i]
            ? cut(cells[i], widths[i]).padEnd(widths[i] + GAP)
            : "",
      )
      .join("")
      .trimEnd()
      .slice(0, idLast ? undefined : width),
  );
  return { lines, squeezed, crowded };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** What `preview list` prints. `empty` are the build lists with no previews, shown with --all. */
export function listText(
  previews: ListedPreview[],
  empty: PlatformIndex[],
  now: number,
  width: number = TABLE_WIDTH,
): string {
  const lines =
    previews.length > 0
      ? [
          ...tableLines(previews, now, { width }),
          "",
          `${plural(previews.length, "preview")}. Remove one with \`preview unpublish <id>\`, or run it with no id to pick.`,
        ]
      : ["No previews are published."];
  if (empty.length > 0)
    lines.push(
      "",
      "Builds with no previews",
      ...empty.map((i) => `  ${i.platform.padEnd(8)}${i.key}`),
    );
  return `${lines.join("\n")}\n`;
}

/** JSON lines: one per preview and environment, then with --all one `{ platform, key, empty: true }` per empty list. */
export const listJson = (
  previews: ListedPreview[],
  empty: PlatformIndex[],
): string =>
  [
    ...previews,
    ...empty.map(({ platform, key }) => ({ platform, key, empty: true })),
  ]
    .map((line) => `${JSON.stringify(line)}\n`)
    .join("");
