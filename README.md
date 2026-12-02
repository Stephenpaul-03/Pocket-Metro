# Pocket Metro

Pocket Metro is an Android beta for testing JavaScript updates on a phone. It imports an Expo export ZIP and serves the bundle and assets over localhost to an installed Android debug build.

## Install a test build

Open [Pocket Metro Android APK](https://github.com/Stephenpaul-03/Pocket-Metro/actions/workflows/template-apk.yml) in GitHub Actions and select **Run workflow**. When the run passes, download the `pocket-metro-android-arm64` artifact from its **Artifacts** section. Extract it and install the APK. The artifact also contains its SHA-256 checksum and is available for 14 days.

The workflow builds a standalone ARM64 APK for testing. It uses development signing and a separate `.releasecheck` package ID.

## Load an update

1. Install the target app's Android debug build on the same phone.
2. Export the target project's Android JavaScript and assets:

   ```sh
   npx expo export --platform android --no-bytecode --dump-assetmap --output-dir dist
   npx expo config --json --type public > dist/app.config.json
   (cd dist && zip -r ../update.zip .)
   ```

3. In Pocket Metro, select the target under **Debug app** and import the ZIP with **Add update**.
4. Tap **Serve & open**. If the Expo dev launcher asks for a URL, enter `http://127.0.0.1:8081`.

Use an export that matches the native dependencies in the installed debug build. See [testing](docs/testing.md) for export metadata and device checks.

In **Updates**, use the bundle menu to pin, unpin, or delete a bundle. Pins stay at the top and are kept when a new import removes old unpinned bundles. You can undo a deletion before Pocket Metro removes the bundle files. Check or change the server notification permission under **Settings → Permissions**.

## Develop locally

Use Node.js 22, JDK 17, and the Android SDK. The app includes its fonts.

```sh
npm ci
npm run check:release
npm run android
```

To build the same ARM64 test APK locally, run `npm run build:android:release -- --abi=arm64-v8a --test-signing`. The output goes to `dist/releases/`. For production signing, set `APP_ANDROID_KEYSTORE_PATH`, `APP_ANDROID_KEYSTORE_PASSWORD`, `APP_ANDROID_KEY_ALIAS`, and `APP_ANDROID_KEY_PASSWORD`.

## Origin and license

Derived from Tally by Stephen Paul. Original code remains GPL-3.0-only. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Bundled Figtree and Bebas Neue fonts retain their SIL Open Font License terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
