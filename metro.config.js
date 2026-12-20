// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web build (used only by the local web preview, see scripts/preview-web.js)
// ships a WebAssembly file.
config.resolver.assetExts.push('wasm');

module.exports = config;
