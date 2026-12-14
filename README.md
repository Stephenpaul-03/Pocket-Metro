# Pocket Metro

Pocket Metro lets you test JavaScript and asset updates to your Expo app on an Android phone. Install a compatible debug build of your app once, then load new bundles from ZIP files without rebuilding or reinstalling the APK for each JavaScript-only change.

It's useful for checking a UI fix on a real device, sharing a preview with a tester who already has the debug APK, or switching between two builds to compare their behavior. Once the ZIP is on the phone, Pocket Metro can serve it offline. The target app still needs internet access for any features that depend on it.

Read the [setup guide](https://stephenpaul-03.github.io/Zero/pages/pocket-metro/setup-guide/), [privacy policy](https://stephenpaul-03.github.io/Zero/pages/pocket-metro/privacy-policy/), [open source licenses](https://stephenpaul-03.github.io/Zero/pages/pocket-metro/open-source-licenses/), and [support guide](https://stephenpaul-03.github.io/Zero/pages/pocket-metro/support/).

## How it works

1. Export the Android JavaScript bundle and assets from your Expo project and copy the ZIP to the phone.
2. Pocket Metro checks the archive and stores its files on the phone under the selected app.
3. **Serve** starts a small HTTP server on loopback, starting with port 8081. **Open** launches the selected debug app with the running server URL. The installed debug build requests the bundle and assets from that address. Expo development builds can also request a launch manifest.
4. To try another export, select its bundle in Pocket Metro and reload the target app. Use **Server Output** to see server activity and **Stop** when you're done.

The server listens on the phone's loopback address, which is reachable from apps on that phone. The console shows server startup, HTTP requests, and app messages sent to Metro’s `/hot` log socket. Standard production exports do not forward JavaScript console output. For compatible Expo projects that need forwarded console logs, add `--dev` to the export command. This workflow uses a static export and a manual reload. For live editing and Fast Refresh, use your project's normal Metro development server.

## Try an update

### 1. Install the two Android apps

- **Pocket Metro.** Run the [Pocket Metro Android APK workflow](https://github.com/Stephenpaul-03/Pocket-Metro/actions/workflows/template-apk.yml). Download and extract the `pocket-metro-android-arm64` artifact, then install the APK. The preview supports ARM64 devices, uses test signing and a separate `.releasecheck` package ID, and includes a SHA-256 checksum. The artifact is available for 14 days.
- **Your target app.** Install a debuggable Android build of your app on the same phone. An Expo development build with the Expo dev launcher is the simplest setup. A React Native debug build can also work if it can load from a configurable development-server address.

### 2. Export a ZIP from the target project

Run these commands from the Expo project you want to test:

```sh
npx expo export --platform android --no-bytecode --dump-assetmap --output-dir dist
npx expo config --json --type public > dist/app.config.json
(cd dist && zip -r ../update.zip .)
```

Use a fresh output directory and copy `update.zip` to the phone. The ZIP needs the Android JavaScript bundle, `metadata.json`, `assetmap.json`, and the exported assets. If you want Pocket Metro to open the Expo dev launcher directly, add an optional `pocket-metro.json` to the export before zipping it. The [device testing guide](docs/testing.md#testing-the-server-on-a-phone) covers the metadata and launcher setup.

### 3. Load the update

1. In Pocket Metro, select the target under **Debug app**.
2. Tap **Add bundle** and choose the ZIP. Select the bundle you want to serve from **Bundles**.
3. Tap **Serve**, then **Open**. If the Expo launcher asks for a URL, enter `http://127.0.0.1:<port>` using the port shown in the status row. For a React Native debug build, set its dev-server host to the same address and reload.

Keep the export compatible with the native dependencies and configuration already built into the target APK. If a change adds a native module or changes Android permissions or native configuration, rebuild the target APK first. Pocket Metro is intended for Android development builds and on-device testing.

## Manage and troubleshoot bundles

- **Keep a known-good build.** Pin it from the bundle menu. Pinned bundles stay at the top and are kept when new imports prune older unpinned bundles. The app keeps up to ten unpinned bundles per target.
- **Remove a bundle.** Use **Delete bundle** from the same menu. You can undo the deletion during the on-screen undo period.
- **Target missing from Debug app.** Check that you installed a launchable, debuggable build on the same phone.
- **Launcher or assets fail to load.** Confirm the server is running, check the localhost URL, then use **Server Output** to see whether the target requested the manifest, bundle, and assets. Check that the ZIP includes the asset map and all referenced files.
- **Server notification missing.** Check **Settings → Permissions** for the Android notification permission.

## Develop Pocket Metro

Use Node.js 22, JDK 17, and the Android SDK. The fonts are included in the repository.

```sh
npm ci
npm run check:release
npm run android
```

To build the ARM64 preview APK locally, run:

```sh
npm run build:android:release -- --abi=arm64-v8a --test-signing
```

The build writes to `dist/releases/`. For production signing, set `APP_ANDROID_KEYSTORE_PATH`, `APP_ANDROID_KEYSTORE_PASSWORD`, `APP_ANDROID_KEY_ALIAS`, and `APP_ANDROID_KEY_PASSWORD`.

## Origin and license

Derived from Tally by Stephen Paul. The original code is GPL-3.0-only. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Bundled Figtree and Bebas Neue fonts retain their SIL Open Font License terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
