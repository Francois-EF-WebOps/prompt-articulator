# Standalone Android APK

## Architecture

- The Android application is a small native Activity containing an Android WebView.
- The React/Vite production build is copied into the APK under `app/src/main/assets/`.
- `WebViewAssetLoader` serves the bundled files from the HTTPS-style local origin `appassets.androidplatform.net`.
- The app has no Internet permission. Requests outside the bundled asset origin are blocked.
- JavaScript and DOM storage are enabled for the existing React application and its local draft history.
- Native bridge methods provide clipboard and Android share-sheet support.
- The Android build skips PWA service-worker registration; offline operation comes from the embedded files, not a remote website or browser cache.

## Build a test APK

The GitHub Actions workflow **Build Prompt Articulator Android APK** builds a debug APK and uploads it as a 14-day workflow artifact. Download the artifact from the successful workflow run and install the APK on a test Android phone.

The debug build uses a separate application ID ending in `.debug`. It can coexist with a future release build, but it is not suitable for customer distribution.

## Release signing and website download

Before public distribution:

1. Generate a permanent release keystore locally with `keytool`.
2. Keep the keystore and passwords out of Git; retain secure offline backups.
3. Add signing secrets to the build environment only after deciding where the private key will be stored.
4. Build and sign a release APK.
5. Verify its signature, checksum, installed behaviour, upgrade path and offline operation.
6. The website links to the stable URL `https://github.com/Francois-EF-WebOps/prompt-articulator/releases/latest/download/Prompt-Articulator.apk`.

### Automatic releases

The **Publish Prompt Articulator Android release** workflow runs when app source, Android project, or build configuration changes reach `main`. It creates a versioned GitHub Release and attaches:

- `Prompt-Articulator.apk` — the signed installer.
- `Prompt-Articulator.apk.sha256` — SHA-256 checksum.

The website always points to the latest release asset, so the download URL does not change between app updates. The workflow also supports manual dispatch from the Actions tab.

Configure these repository Actions secrets before merging/enabling the release workflow:

- `ANDROID_SIGNING_KEYSTORE_BASE64` — base64-encoded permanent JKS/PKCS12 keystore.
- `ANDROID_KEYSTORE_PASSWORD` — keystore password.
- `ANDROID_KEY_ALIAS` — signing-key alias.
- `ANDROID_KEY_PASSWORD` — key password.

Keep two offline backups of the keystore and store its passwords separately. Losing the key prevents Android in-place updates for existing installations. Never commit the keystore or passwords to this repository.

Never publish a debug-signed APK as the customer release. Do not commit a keystore or passwords to this repository.
