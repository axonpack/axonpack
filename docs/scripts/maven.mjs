// Packages that publish to Maven Central instead of npm, shared by fetch-packages and
// sync-changelog. No dependencies: the version comes from maven-metadata.xml, the description and
// licence from the POM, and the release notes from the repo's release-please CHANGELOG.md at the
// tag of the version Maven serves, so the notes are the ones that shipped (the same idea as reading
// the npm tarball).

/** `slug` is the docs folder; `tagPrefix` is what release-please puts before the version in the tag. */
export const MAVEN_PACKAGES = [
  {
    slug: "kmp-query",
    group: "dev.axonpack.kmp-query",
    artifact: "kmp-query",
    repo: "axonpack/kmp-query",
    tagPrefix: "kmp-query-",
  },
];

const text = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
};

const base = ({ group, artifact }) =>
  `https://repo1.maven.org/maven2/${group.replaceAll(".", "/")}/${artifact}`;

export const mavenName = ({ group, artifact }) => `${group}:${artifact}`;
export const mavenHref = ({ group, artifact }) =>
  `https://central.sonatype.com/artifact/${group}/${artifact}`;

/** The newest release, and the POM fields the catalogue shows. */
export async function readMaven(pkg) {
  const metadata = await text(`${base(pkg)}/maven-metadata.xml`);
  const version = metadata.match(/<release>([^<]+)<\/release>/)?.[1] ?? metadata.match(/<latest>([^<]+)<\/latest>/)?.[1];
  if (!version) throw new Error(`no release in the metadata of ${mavenName(pkg)}`);
  const pom = await text(`${base(pkg)}/${version}/${pkg.artifact}-${version}.pom`);
  return {
    version,
    description: pom.match(/<description>([^<]*)<\/description>/)?.[1]?.trim() ?? "",
    license: pom.match(/<license>\s*<name>([^<]*)<\/name>/)?.[1]?.trim() ?? null,
  };
}

/** CHANGELOG.md as it was at the tag of `version`. */
export const readMavenChangelog = ({ repo, tagPrefix }, version) =>
  text(`https://raw.githubusercontent.com/${repo}/${tagPrefix}${version}/CHANGELOG.md`);

// release-please writes "## [3.0.0](compare-link) (2026-12-27)" (the first release has a bare
// "## 1.0.0"), then "### Features", "### Bug Fixes" or "### ⚠ BREAKING CHANGES" with "* text
// ([sha](link))" bullets. The sha and issue links are dropped: the site has no use for them.
const BUMP = [
  [/BREAKING/, "major"],
  [/Features/, "minor"],
];
const RANK = { major: 3, minor: 2, patch: 1 };

export function parseReleasePlease(markdown) {
  const releases = [];
  for (const section of markdown.split(/^## +(?=\[?\d)/m).slice(1)) {
    const [heading, ...rest] = section.split("\n");
    const version = heading.match(/^\[?(\d+\.\d+\.\d+[^\]\s]*)/)?.[1];
    if (!version) continue;
    const date = heading.match(/\((\d{4}-\d{2}-\d{2})\)\s*$/)?.[1] ?? null;
    let bump = null;
    const groups = [];
    for (const line of rest) {
      const title = line.match(/^### +(.*\S)/)?.[1];
      if (title) {
        const kind = BUMP.find(([pattern]) => pattern.test(title))?.[1] ?? "patch";
        if (!bump || RANK[kind] > RANK[bump]) bump = kind;
        groups.push({ title, items: [] });
      } else if (/^\* /.test(line) && groups.length) {
        const item = line.slice(2).replace(/\s*\(\[[^\]]+\]\([^)]*\)\)/g, "").trim();
        if (item) groups.at(-1).items.push(item);
      }
    }
    releases.push({ version, date, bump, groups });
  }
  return releases;
}
