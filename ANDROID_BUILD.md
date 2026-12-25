# Standalone Android APK

## Architecture

- The Android application is a small native Activity containing an Android WebView.
- The React/Vite production build is copied into the APK under `app/src/main/assets/`.
- `WebViewAssetLoader` serves bundled files from the local HTTPS-style origin `appassets.androidplatform.net`.
- The app has no Internet permission. Requests outside the bundled asset origin are blocked.
- JavaScript and DOM storage are enabled for the existing React application and its local draft history.
- Native bridge methods provide clipboard and Android share-sheet support.
- The Android build skips PWA service-worker registration; offline operation comes from embedded files, not a remote website or browser cache.

## Build a test APK

The GitHub Actions workflow **Build Prompt Articulator Android APK** builds a debug APK and uploads it as a 14-day workflow artifact. Download the artifact from a successful workflow run and install the APK on a test Android phone.

The debug build uses a separate application ID ending in `.debug`. It can coexist with the customer release, but it is not suitable for public distribution.

## Permanent release signing

The release signing key must be generated once and retained for the lifetime of this Android application. Losing or replacing it prevents normal in-place updates for existing installations.

Generate the key on a computer with Java `keytool` installed:

```bash
keytool -genkeypair -v -keystore prompt-articulator-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias prompt-articulator
```

Use the alias `prompt-articulator`. Choose strong unique passwords. Do not paste the passwords or keystore into chat, email, issues, or source control.

Make two encrypted/offline backups of the keystore in separate secure locations. Store the keystore password and key password separately from those backups. Confirm that you can restore a backup before configuring automation.

## Configure GitHub Actions secrets

In the repository, open **Settings → Secrets and variables → Actions → New repository secret**. Add these four secrets:

- `ANDROID_SIGNING_KEYSTORE_BASE64` — base64-encoded contents of the permanent keystore file.
- `ANDROID_KEYSTORE_PASSWORD` — keystore password.
- `ANDROID_KEY_ALIAS` — `prompt-articulator`.
- `ANDROID_KEY_PASSWORD` — private-key password.

Create the Base64 value locally; never print it into a terminal transcript that may be shared:

- macOS/Linux: `base64 -w 0 prompt-articulator-release.jks` (on macOS, use `base64 < prompt-articulator-release.jks | tr -d '\\n'`).
- Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("prompt-articulator-release.jks"))`.

Paste the resulting value directly into the GitHub secret field. Do not put it in a repository file or GitHub issue.

## Automatic releases

The **Publish Prompt Articulator Android release** workflow runs when app source, Android project, or build configuration changes reach `main`. It:

1. Requires all four signing secrets and fails closed if any are missing.
2. Exposes signing secrets only to the steps that need them, not to dependency installation.
3. Builds the release APK.
4. Verifies the APK signature and SHA-256 checksum.
5. Publishes a versioned GitHub Release with:
   - `Prompt-Articulator.apk` — signed installer.
   - `Prompt-Articulator.apk.sha256` — SHA-256 checksum.
6. Removes the temporary keystore from the runner.

The website uses this stable download URL:
https://github.com/Francois-EF-WebOps/prompt-articulator/releases/latest/download/Prompt-Articulator.apk

Never publish a debug-signed APK as the customer release. Do not commit a keystore, Base64 keystore value, or passwords to this repository.
