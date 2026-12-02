# Pocket Metro — build brief

You are working in the `pocket-metro` repository (currently empty or near-empty). Build **Pocket Metro**: an Android app that acts as a tiny Metro server *on the phone*, so an existing React Native / Expo **debug build** of another app can load new JS from a zip without a laptop or a native rebuild.

First step: save this whole brief as `docs/PLAN.md` in the repo so later sessions can re-read it. Then work through the milestones in order. After each milestone: run `npm run check:release`, fix anything it reports, and make one commit with a clear message. Stop and report after Milestone 2 so I can test on a device before you continue.

---

## How it works (read this before writing code)

1. CI in the *target* app's repo runs `npx expo export --platform android --no-bytecode --dump-assetmap`, adds a small manifest, zips it and attaches it to a GitHub Release.
2. On the phone, I get that zip (download from GitHub, or it arrives in WhatsApp) and open it in Pocket Metro.
3. Pocket Metro unzips it into its own storage and runs an HTTP server on `127.0.0.1:8081`, inside an Android foreground service so it stays alive.
4. The target debug build (unchanged) asks `localhost:8081` for its bundle, exactly as it would ask Metro, and gets the JS from Pocket Metro.

Android only. Do not do any iOS work. Leave the existing iOS config alone.

---

## Milestone 1 — Bring in the starter kit and strip web support

### 1a. Copy the kit
- Sparse-clone `https://github.com/Stephenpaul-03/Starter-Kits` into a temp folder **outside** this repo, checking out only `expo-native-web-paper-gallery/`.
- Copy that folder's **contents** (including dotfiles: `.github/`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.nvmrc`, `.vscode/`) into the root of this repo. Do not copy any `.git` directory. Delete the temp clone afterwards.
- Keep `LICENSE`, `NOTICE` and `THIRD_PARTY_NOTICES.md` as they are.
- Run `npm ci`, then:
  `npm run configure -- "Pocket Metro" pocket-metro com.stephenpaul.pocketmetro`
- Read the kit's `README.md` and `docs/testing.md` once so you know its conventions (`@/` path alias, `src/config/app.ts` page registry, `components/`, `theme/`, `npm run check:release`).

### 1b. Remove web support completely
- `package.json`: remove the `react-dom` and `react-native-web` dependencies and the `web` and `build:web` scripts. Run `npm install` so `package-lock.json` updates.
- `app.json`: remove the whole `"web"` block. Delete `assets/images/favicon.png`.
- Delete `hooks/use-color-scheme.web.ts`.
- Remove every `Platform.OS === "web"` / `!== "web"` branch so only the native path is left. Known places:
  - `components/OverflowMenu.tsx` (web-only focus calls)
  - `components/alert/AlertModal.tsx` (`isMobile` calculation)
  - `hooks/use-tablet-layout.ts` (`window` vs `Dimensions`)
  - `hooks/use-escape-to-close.ts` (web-only, so it does nothing on native; delete the hook and its call sites)
- Update `navigation/__tests__/tablet-layout.test.cjs`, which currently fakes `Platform.OS = 'web'`, so it tests the native path.
- Search again for leftovers (`grep -rni "web" --exclude-dir=node_modules`, ignoring `webp` and unrelated words) and clean up the README: remove "browser preview", `npm run web`, `build:web`, and the wide-browser-window wording.
- Rename the Android APK workflow's artifact from `starter-android-arm64-preview` to `pocket-metro-android-arm64` in `.github/workflows/template-apk.yml`.

### 1c. Reduce to one page
The kit has a 3-page swipe pager with a tab bar. Pocket Metro needs **one screen**.
- Replace the pager in `src/screens/MainScreen.tsx` with a single scrollable page that renders a new `src/screens/HomeScreen.tsx`. Remove the tab bar and tablet rail from this screen, and remove the pager-specific code and tests that no longer apply (`navigation/pagerGeometry.ts` and its tests, if nothing else uses them).
- Keep the `AppBar` with title "Pocket Metro" and keep the kit's Settings, so appearance and theme still work.
- Remove the Component Demo screen and `StarterComponentExamples` from navigation and settings. Keep the shared components themselves.

`npm run check:release` must pass. Commit.

---

## Milestone 2 — Native server module and the one-page UI

### 2a. Local Expo module (Kotlin): `modules/pocket-metro-server`
Create it with `npx create-expo-module@latest --local pocket-metro-server` and make it Android-only. Add the NanoHTTPD dependency (`org.nanohttpd:nanohttpd:2.3.1`) to the module's `android/build.gradle`.

Kotlin files:

**`PocketMetroService.kt`**: an Android foreground service.
- `foregroundServiceType="specialUse"` with the `android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE` property ("local development server for debug builds").
- Its notification shows "Serving <app label> · <update short sha> on :8081" and has a **Stop** action.
- Owns the server instance. Exposes a static `isRunning` and the current state.

**`PocketMetroServer.kt`**: a NanoHTTPD server bound to **`127.0.0.1` only** (never all interfaces), default port 8081. It is data-driven: on start it reads `<updateDir>/serve-index.json` (written by the TS install step, see 2b) and serves from that. Routes:
- `GET /status` → `packager-status:running`
- `GET /` and any manifest request from **expo-dev-client** → an Expo manifest (see "Dev client" below)
- Any path ending in `.bundle`, plus the exact bundle path from the index → the JS bundle, `application/javascript`, streamed
- `GET /assets/...` → **ignore the query string** and look up the path in the index's `assets` map, then stream the file with the right content type (png, jpg, gif, webp, svg, ttf, otf, json, mp3/mp4, else `application/octet-stream`)
- Anything else → 404 with a plain-text reason
- Log each request (method, path, status, ms) to logcat with tag `PocketMetro`, and keep the last 100 in memory.

**`PocketMetroModule.kt`**: the Expo module API exposed to JS:
- `start(updateDir: String, port: Int, appLabel: String)` → starts the foreground service
- `stop()`
- `isRunning(): Boolean`
- `getRequestLog(): List<Map>`
- `listDebuggableApps(): List<{ packageName, label, versionName, iconBase64? }>`: installed apps that have `ApplicationInfo.FLAG_DEBUGGABLE` and a launch intent, excluding Pocket Metro itself
- `launchApp(packageName: String)` and `openUrl(url: String)` (for the dev-client deep link)
- `unzip(sourceUri: String, destDir: String)` as an AsyncFunction: accepts `content://` URIs (document picker, WhatsApp shares) and `file://` paths, uses `java.util.zip`, and **rejects zip-slip paths** (entries that resolve outside `destDir`)
- An event `onStateChange` ({ running, port, updateId }) when the service starts or stops, including Stop from the notification

Android manifest additions (through the module's manifest or a config plugin, so `expo prebuild` regenerates them): `INTERNET`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, `QUERY_ALL_PACKAGES` (this app is sideloaded, never published to Play), plus the service declaration. Request `POST_NOTIFICATIONS` at runtime before the first start, using the kit's `PermissionRequestModal`.

### 2b. Install step (TypeScript): `src/updates/`
The zip format, produced by the CI template in Milestone 3, is the `expo export` output folder plus two files at the root:
```
metadata.json            (from expo export)
assetmap.json            (from --dump-assetmap)
_expo/static/js/android/<entry>-<hash>.js
assets/<fileHash>        (asset files, named by content hash, no extension)
app.config.json          (npx expo config --json --type public)
pocket-metro.json        { "package", "appName", "scheme", "branch", "gitSha", "commitMessage", "createdAt", "fingerprint" }
```
Handle a zip whose files sit inside one top-level folder by detecting and unwrapping it.

`installUpdate(uri)`:
1. Unzip with the native `unzip` into `documentDirectory/updates/<package>/<updateId>/`. `updateId` = `<createdAt>-<gitSha7>`; if `pocket-metro.json` is missing, use a timestamp and mark it "unknown".
2. Read `metadata.json` → `fileMetadata.android.bundle` gives the bundle path.
3. Read `assetmap.json` and build the asset path map. For each asset and each index `i` in `scales`:
   `key = httpServerLocation + "/" + name + (scale === 1 ? "" : "@" + scale + "x") + "." + type`
   → `value = "assets/" + fileHashes[i]`
4. Write `serve-index.json`: `{ bundlePath, assets: { [urlPath]: relativeFile }, manifest: <app.config.json contents or null>, meta: <pocket-metro.json> }`.
5. Save a record in AsyncStorage under the package: id, meta, size, installedAt, active flag. Return the record.

Validation: if `pocket-metro.json.package` doesn't match the selected app, show an AlertModal warning ("This update was built for X, but you picked Y. Continue anyway?").

Also: `listUpdates(package)`, `setActive(package, id)`, `deleteUpdate(package, id)` (removes files too), and a cap of the last 10 updates per app (oldest deleted automatically).

### 2c. The screen (`HomeScreen.tsx`)
Keep it minimal and clean, built only from the kit's existing components (`Page`, `ContentCard`, `SectionLabel`, `SearchablePicker`, `ActionRow`, `AdaptiveDataList`, `EmptyStates`, `OverflowMenu`, `AlertModal`, `ToastProvider` / `UndoSnackbar`) and its theme. No new UI libraries. Top to bottom:

1. **Debug app**: a `SearchablePicker` listing `listDebuggableApps()` (label, package name, icon if available). Remember the last pick.
2. **Add update**: one row/button that opens `expo-document-picker` (accept `application/zip` and `application/octet-stream`; files from WhatsApp often come through as the latter), then runs `installUpdate`. Show progress, then a toast.
3. **Recent updates** for the selected app, newest first: commit message (or "Untitled update"), `branch · sha7 · relative time`, and an "Active" badge. Tap to make active. Overflow menu: Make active / Delete (with undo snackbar). Show an empty state when there are none.
4. **Big CTA** pinned at the bottom:
   - Disabled until an app and an active update exist.
   - Idle: **"Serve & open <App>"** → `start(...)`, then open the app (see "Dev client" below for how).
   - Running: **"Stop server"**, with a small "Serving <sha7> on :8081" line above it.
   - If you change the active update while the server is running, restart the server automatically.
5. **Server log** (collapsed by default, at the very bottom): the last requests from `getRequestLog()`, refreshed every second while expanded. This is how I'll debug on the phone without a laptop.

Add `expo-document-picker` and `expo-file-system` via `npx expo install`.

### Dev client
My target apps use **expo-dev-client**, so its launcher must load from Pocket Metro. A plain `expo run:android` debug build without dev client should also work; it only needs `/status` and the bundle route.
- **Don't guess the manifest format.** Read how Expo CLI serves it: `node_modules/@expo/cli` (the manifest middleware, e.g. `ExpoGoManifestHandlerMiddleware` and the `ManifestMiddleware` base) for the response shape and the header/`Accept` negotiation, including JSON vs multipart and `expo-protocol-version`. Then check how expo-dev-launcher's Android code requests and parses it. Implement the same thing in `PocketMetroServer.kt`, with:
  - `launchAsset.url` = `http://127.0.0.1:<port>/<bundlePath>?platform=android&dev=false&minify=false`
  - `extra.expoClient` = the zip's `app.config.json`
  - a stable `id` derived from the updateId, and `createdAt` from the meta
- **Open the app straight into Pocket Metro's server:** if the update has a `scheme`, open `<scheme>://expo-development-client/?url=<urlencoded http://127.0.0.1:8081>` with `openUrl`. Otherwise fall back to `launchApp(package)` and show a hint: "In the dev launcher, enter http://127.0.0.1:8081".
- Note the exact expo-dev-client and @expo/cli versions you checked in a comment in the server file.

`npm run check:release` must pass, and `npx expo prebuild --clean && npm run android` must build. Commit. **Stop here and report**: what you built, how to test it, and anything you weren't sure about (especially the dev-client manifest).

---

## Milestone 3 — CI template for target apps, and WhatsApp share

Do this only after I've tested Milestone 2 and told you to continue.

### 3a. `ci-templates/export-pocket-metro-update.yml`
A GitHub Actions workflow for me to copy into each **target** app's repo (it is not run in this repo). Triggers: `workflow_dispatch` (with an optional `message` input) and pushes to branches I choose (leave a commented example). Steps:
1. Checkout, setup Node from `.nvmrc`, `npm ci`.
2. `npx expo export --platform android --no-bytecode --dump-assetmap --output-dir dist`
3. `npx expo config --json --type public > dist/app.config.json`
4. Fingerprint: `npx @expo/fingerprint .` and take the hash. Write `dist/pocket-metro.json` with package (`android.package` from the config), appName, scheme, branch, gitSha, commitMessage (the input or the head commit message), createdAt (ISO), fingerprint.
5. Zip the **contents** of `dist/` (no wrapping folder) as `<slug>-<branch>-<sha7>.zip`.
6. Create or update a GitHub Release tagged `pocket-metro-<branch>-<run_number>` with the zip attached, using `gh release create` and `GITHUB_TOKEN` with `contents: write`. Mark it as a prerelease.

Add `docs/target-app-setup.md`: how to copy the workflow, which repo permissions it needs, and how to download the zip on a phone.

### 3b. Open zips shared from other apps
Use `expo-share-intent` (check that its current version supports Expo SDK 54) so that sharing a `.zip` from WhatsApp or Files, or "Open with → Pocket Metro", opens the app and goes straight into the install flow. If no debug app is selected yet, ask for one first. Accept `application/zip` and `application/octet-stream` for `ACTION_SEND` and `ACTION_VIEW`.

`npm run check:release` must pass. Commit.

---

## Ground rules
- The server only ever binds to `127.0.0.1`. Nothing leaves the phone.
- No analytics, no network calls, no third-party services. The only network access is the debug app talking to localhost.
- Keep the Kotlin small and boring. All UI and install logic lives in TypeScript.
- Use the kit's components and theme. Don't add UI libraries.
- Prefer `npx expo install` for Expo packages so versions match SDK 54.
- If something in this brief turns out to be wrong once you look at real source code (Expo CLI, dev launcher, export output layout), follow the source code, then note the difference in `docs/PLAN.md` and in your report.

## Implementation notes through Milestone 2

- The latest create-expo-module CLI requires SDK 56 or later. Pocket Metro uses the SDK 55 CLI's compatible local-module scaffold with Android only.
- Expo CLI 54.0.23 emits an asset map keyed by the overall asset hash. Each asset's `fileHashes` identifies the exported files at its individual scales. The importer also handles duplicate scales by keeping the first file for a scale, as Expo Asset does. Verified with a real SDK 54 export.
- The Expo dev launcher in expo-dev-client 6.0.21 probes with HEAD and uses JSON by default. It checks `extra.expoGo.developer.tool` before using its live-server loader and uses `debuggerHost` to resolve Expo assets. Pocket Metro returns those fields, Expo's protocol version 0 headers, and multipart when requested. The launcher’s recent-app registry requires a display name, so Pocket Metro uses update metadata or the selected app’s label when the Expo config is missing. React Native can request the same exported bundle at a generated `.bundle` URL.
- Update IDs use the ISO creation time with hyphens in place of colons to keep file directory names portable. Full ISO dates are retained in metadata. Imports stage in a temporary private directory until validation and package confirmation succeed. Extraction is capped at 1 GiB and 50,000 entries.
