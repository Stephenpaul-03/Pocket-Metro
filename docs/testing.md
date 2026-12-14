# Verification

Run `npm ci` and `npm run check:release` on a clean checkout.

## Android shell

- Install alongside Tally and confirm Pocket Metro has its own app name and package.
- Confirm the app opens on a single scrollable home screen with a Settings button.
- Change the display mode and accent in Appearance. Restart and confirm both preferences persist. Check true black in dark mode.
- Check portrait, landscape, and split-window layouts. Use Android Back to return from Settings to the home screen.
- Open Settings → Permissions, turn server notifications off in Android settings, then return and verify the status refreshes. Repeat with notifications on.
- Open the About App, Privacy Policy, Open Source Licenses, and support sheets. Confirm the documentation buttons open their corresponding Pocket Metro pages on Zero.

## Testing the server on a phone

1. Install the standalone Pocket Metro test APK and an existing debuggable Android build of your target app on the same phone.
2. In the target repo, run `npx expo export --platform android --no-bytecode --dump-assetmap --output-dir dist` and `npx expo config --json --type public > dist/app.config.json`. Zip the files in `dist`. For direct opening into the Expo launcher, include `pocket-metro.json` with the target build's package and registered scheme, the commit SHA, and an ISO creation date. The zip works without that file, using the manual launcher flow.
3. Choose the target build in **Debug app**, import the zip with **Add bundle**, and tap **Serve**, then **Open**. If the launcher opens without loading the update, enter its localhost URL using the port shown in the status row. In a plain React Native debug build, set its dev server host to `127.0.0.1:<port>`, then reload.
4. Check that the updated UI and an imported image or font load. Use **Server Output** to inspect the manifest, bundle, and asset requests. Switch to a second bundle while serving and reload the target to pick it up. Stop from the notification and confirm Pocket Metro returns to its idle state.
5. Cancel an app-package mismatch and verify the list stays unchanged. Pin an older bundle and check that it moves to the top and stays pinned after restarting Pocket Metro. Unpin it and check that it returns to its original order.
6. Choose **Delete bundle** from the bundle menu. Try **Undo**, then delete the bundle again and let the undo period expire. Verify that it stays deleted after restart. Repeat for the active bundle while serving, and confirm the server switches to the next bundle or stops when the list is empty.

Use a zip from the target APK's native dependency set. A JS-only export cannot supply a native module that the target APK lacks.
