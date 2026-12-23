const { getDefaultConfig } = require('expo/metro-config');
const { withDevtools } = require('@axonpack/expo-devtools/metro');

// Adds the Axonpack tab to React Native DevTools (press `j` in Metro).
module.exports = withDevtools(getDefaultConfig(__dirname));
