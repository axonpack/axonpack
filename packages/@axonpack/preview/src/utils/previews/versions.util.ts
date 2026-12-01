type BuildVersion = { appVersion: string; buildNumber: string };

// An entry from an older publish may lack either field.
const parts = (version: string | undefined) => (version ?? "").split(/[.+-]/);

/** One part of a version: by number when both are numbers ("10" after "9"), by text otherwise. */
const comparePart = (a = "", b = "") => {
  const x = Number(a);
  const y = Number(b);
  if (a !== "" && b !== "" && Number.isFinite(x) && Number.isFinite(y))
    return x - y;
  return a.localeCompare(b);
};

const compareVersion = (a?: string, b?: string) => {
  const x = parts(a);
  const y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const order = comparePart(x[i] ?? "0", y[i] ?? "0");
    if (order !== 0) return order;
  }
  return 0;
};

/**
 * Below 0 when `a` is the older build, above 0 when it is the newer one: the app version first,
 * then the build number. A fingerprint can't be put in order, so the `newer` policy compares the
 * versions recorded in the entries in both compatibility modes.
 */
export const compareBuilds = (a: BuildVersion, b: BuildVersion): number =>
  compareVersion(a.appVersion, b.appVersion) ||
  compareVersion(a.buildNumber, b.buildNumber);
