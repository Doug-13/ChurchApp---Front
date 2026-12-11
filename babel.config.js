module.exports = (api) => {
  const isProd = api.env("production");
  return {
    presets: ["module:@react-native/babel-preset"],
    plugins: [
      // Remove console.log/info/debug do bundle de release (mantém warn/error).
      ...(isProd ? [["transform-remove-console", { exclude: ["error", "warn"] }]] : []),
      "react-native-reanimated/plugin", // sempre por último
    ],
  };
};
