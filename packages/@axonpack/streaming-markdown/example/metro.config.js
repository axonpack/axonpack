const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const libRoot = path.resolve(__dirname, '..');

// The workspace install gives the library its own copy of react, react-native and the Expo
// modules. Two copies in one bundle break hooks and native modules, so anything the library imports
// is resolved from this app instead.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromLib =
    context.originModulePath.startsWith(libRoot + path.sep) &&
    !context.originModulePath.startsWith(__dirname + path.sep) &&
    !moduleName.startsWith('.');
  const origin = fromLib ? path.join(__dirname, 'index.ts') : context.originModulePath;
  // The library loads from src/ through its `expo-source` export, so a change shows on reload with
  // no build step. Only for the library: other packages may point the condition at unpublished files.
  const conditions =
    moduleName === '@axonpack/streaming-markdown'
      ? [...context.unstable_conditionNames, 'expo-source']
      : context.unstable_conditionNames;
  return context.resolveRequest(
    { ...context, originModulePath: origin, unstable_conditionNames: conditions },
    moduleName,
    platform
  );
};

module.exports = config;
