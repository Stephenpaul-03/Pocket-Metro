const identity = require("./app.identity.json");
module.exports = ({ config }) => ({
  ...config,
  name: identity.name,
  slug: identity.slug,
  scheme: identity.scheme,
  android: { ...config.android, package: identity.androidPackage },
  ios: { ...config.ios, bundleIdentifier: identity.iosBundleIdentifier },
});
