#!/usr/bin/env bash
# Makes an app from the packed template, the way a user would, then checks it. Slow: it installs
# a whole Expo app. Run it from anywhere: `bash checks/e2e.sh [work-dir]`. With
# `TEMPLATE=@axonpack/expo-template@58.0.0` it uses the published package instead of packing this one.
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
work="${1:-$(mktemp -d)}"
mkdir -p "$work"
echo "work dir: $work"

if [ -z "${TEMPLATE:-}" ]; then
  (cd "$work" && npm pack "$here" --silent >/dev/null)
  TEMPLATE="$(ls "$work"/axonpack-expo-template-*.tgz)"
fi

cd "$work"
# `--yes` takes the defaults, and npm as the package manager since the command is run through npx.
npx --yes create-expo-app@latest app --template "$TEMPLATE" --yes --no-install >/dev/null
cd app
# For a devtools release that is not on npm yet: `DEVTOOLS_TARBALL=/path/to/axonpack-expo-devtools-x.tgz`.
if [ -n "${DEVTOOLS_TARBALL:-}" ]; then
  npm pkg set "dependencies.@axonpack/expo-devtools=file:$DEVTOOLS_TARBALL" >/dev/null
fi
npm install --no-audit --no-fund --loglevel=error

echo "== expo install --check"; npx expo install --check
echo "== tsc"; npx expo customize tsconfig.json >/dev/null 2>&1 || true; npx tsc --noEmit
echo "== oxlint"; npx oxlint .

# Release bundles are exported with __DEV__ false (`--no-dev` is the default for export).
for platform in ios android; do
  echo "== expo export $platform"
  npx expo export --platform "$platform" --output-dir "dist-$platform"
done

# `enabled: __DEV__` becomes `enabled:!1` in a release bundle, so the provider turns itself off.
# The devtools code still ships, as the docs say (crash reports have to), so the gate is what is
# checked. A bundle without Hermes bytecode is plain JS, which can be searched.
npx expo export --platform ios --no-bytecode --output-dir dist-js >/dev/null
echo "== release gate"
grep -ho 'enabled:!1,storage:{adapters' dist-js/_expo/static/js/ios/*.js | head -1 | grep -q . \
  || { echo "FAIL: the devtools config is not enabled:!1 in the release bundle"; exit 1; }
echo "devtools config is enabled:!1 in the release bundle"
echo "OK: $work/app"
