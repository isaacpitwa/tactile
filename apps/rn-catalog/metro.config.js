// Resolves `@tactile/react-native` to the package source in this repo. Imports made from that source
// (react-native, Reanimated) resolve from this app's node_modules, never the package's own dev copies,
// so there is exactly one copy of each native library in the bundle.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const tactilePackage = path.resolve(__dirname, "../../platforms/react-native");
const escape = (p) => p.replace(/[/\\^$.*+?()[\]{}|-]/g, "\\$&");

config.watchFolders = [path.join(tactilePackage, "src")];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
config.resolver.extraNodeModules = { "@tactile/react-native": path.join(tactilePackage, "src") };
config.resolver.blockList = [new RegExp(`^${escape(path.join(tactilePackage, "node_modules"))}/.*`)];

module.exports = config;
