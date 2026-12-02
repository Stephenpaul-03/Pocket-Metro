const { withAppBuildGradle, withGradleProperties, withDangerousMod } = require("expo/config-plugins");
const fs = require("node:fs/promises");
const path = require("node:path");

const releaseProperties = {
  "android.enableMinifyInReleaseBuilds": "true",
  "android.enableShrinkResourcesInReleaseBuilds": "true",
  // Keep native libraries directly loadable instead of extracting them at install time.
  "expo.useLegacyPackaging": "false",
  "expo.gif.enabled": "false",
  "expo.webp.enabled": "false",
};

const signingSetup = `// Starter release signing: credentials stay outside source control.
def starterSigningNames = ["APP_ANDROID_KEYSTORE_PATH", "APP_ANDROID_KEYSTORE_PASSWORD", "APP_ANDROID_KEY_ALIAS", "APP_ANDROID_KEY_PASSWORD"]
def starterHasReleaseKey = starterSigningNames.every { System.getenv(it) }
def starterTestSigning = (findProperty("starter.allowDebugSigning") ?: "false").toBoolean()
if (gradle.startParameter.taskNames.any { it.toLowerCase().contains("release") } &&
    starterSigningNames.any { System.getenv(it) } && !starterHasReleaseKey) {
    throw new GradleException("Incomplete Starter release signing credentials. Set all four APP_ANDROID signing variables.")
}
`;

const releaseSigning = `if (starterHasReleaseKey) {
            release {
                storeFile file(System.getenv("APP_ANDROID_KEYSTORE_PATH"))
                storePassword System.getenv("APP_ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("APP_ANDROID_KEY_ALIAS")
                keyPassword System.getenv("APP_ANDROID_KEY_PASSWORD")
            }
        }`;

const windowsNativePaths = `
// Starter Windows native paths: make CMake hash long generated object directories.
if (System.getProperty("os.name").toLowerCase().contains("windows")) {
    android.defaultConfig.externalNativeBuild.cmake.arguments "-DCMAKE_OBJECT_PATH_MAX=256"
    android.externalNativeBuild.cmake.buildStagingDirectory file("$rootDir/../.expo/cxx")
}
`;

function updateProguardRules(source) {
  if (source.includes("# Starter: Expo record reflection")) return source;
  return source + `
# Starter: Expo record reflection must retain converter/allocator implementations.
# Retain Expo record allocation and conversion during release optimization.
-keep class expo.modules.kotlin.records.** { *; }
-keep class expo.modules.kotlin.allocators.** { *; }
-keep class expo.modules.kotlin.types.** { *; }
-keepattributes Signature,InnerClasses,EnclosingMethod,*Annotation*
`;
}

function updateAppBuildGradle(source) {
  const previewConfig = `
// Starter isolated release check: test builds never replace the user's installed app.
android.defaultConfig {
    if ((findProperty("starter.allowDebugSigning") ?: "false").toBoolean()) {
        applicationIdSuffix ".releasecheck"
    }
}
`;
  if (source.includes("// Starter release signing:")) {
    let result = source.includes("// Starter isolated release check:") ? source : source + previewConfig;
    if (!result.includes("// Starter Windows native paths:")) result += windowsNativePaths;
    else result = result.replace(/\/\/ Starter Windows native paths:[\s\S]*?\r?\n}\r?\n?/, windowsNativePaths.trimStart());
    return result;
  }
  const releaseSigningPattern = /(buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
  if (!source.includes("signingConfigs {") || !releaseSigningPattern.test(source)) {
    throw new Error("Starter release plugin: unrecognized Android signing configuration.");
  }
  return source
    .replace("android {", `${signingSetup}\nandroid {`)
    .replace("signingConfigs {", `signingConfigs {\n        ${releaseSigning}`)
    .replace(releaseSigningPattern, "$1signingConfig starterHasReleaseKey ? signingConfigs.release : (starterTestSigning ? signingConfigs.debug : null)")
    .replace('getDefaultProguardFile("proguard-android.txt")', 'getDefaultProguardFile("proguard-android-optimize.txt")') + previewConfig + windowsNativePaths;
}

function withAndroidRelease(config) {
  config = withGradleProperties(config, mod => {
    mod.modResults = mod.modResults.filter(item => item.type !== "property" || !(item.key in releaseProperties));
    for (const [key, value] of Object.entries(releaseProperties)) mod.modResults.push({ type: "property", key, value });
    return mod;
  });
  config = withAppBuildGradle(config, mod => {
    mod.modResults.contents = updateAppBuildGradle(mod.modResults.contents);
    return mod;
  });
  return withDangerousMod(config, ["android", async mod => {
    const file = path.join(mod.modRequest.platformProjectRoot, "app/proguard-rules.pro");
    const current = await fs.readFile(file, "utf8");
    await fs.writeFile(file, updateProguardRules(current));
    return mod;
  }]);
}

module.exports = withAndroidRelease;
module.exports.updateAppBuildGradle = updateAppBuildGradle;
module.exports.updateProguardRules = updateProguardRules;
