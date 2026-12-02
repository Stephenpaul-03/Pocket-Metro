# Pocket Metro

Pocket Metro is an Android app for serving React Native debug builds their JavaScript from an update zip over localhost.

## Development

Use Node.js 22, JDK 17, and the Android SDK. The app includes all its fonts.

```sh
npm ci
npm run check:release
npm run android
```

The app opens on a single home screen. Settings includes display mode, true black, accent color, and motion preferences. Settings uses a split layout on wide tablets.

| Location | Responsibility |
| --- | --- |
| `app.identity.json` | App name, scheme, and native package IDs |
| `src/screens/` | App bar and home screen |
| `src/settings/` | Settings and appearance controls |
| `components/` | Shared product-independent UI |
| `theme/` | Mono surfaces, typography, and accent colors |
| `plugins/`, `scripts/` | Native configuration, validation, and builds |

## APK

Run **Pocket Metro Android APK** manually from GitHub Actions. Download the `pocket-metro-android-arm64` artifact for the standalone ARM64 test APK and checksum. This build uses development signing and a separate `.releasecheck` package ID.

To build locally, run `npm run build:android:release -- --test-signing`. Production signing uses `APP_ANDROID_KEYSTORE_PATH`, `APP_ANDROID_KEYSTORE_PASSWORD`, `APP_ANDROID_KEY_ALIAS`, and `APP_ANDROID_KEY_PASSWORD`.

See [docs/testing.md](docs/testing.md) for verification and [docs/PLAN.md](docs/PLAN.md) for the milestones.

## Origin and license

Derived from Tally by Stephen Paul. Original code remains GPL-3.0-only. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Bundled Figtree and Bebas Neue fonts retain their SIL Open Font License terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
