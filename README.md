# Prompt Articulator

A local-first, Android-friendly prompt articulation PWA. The core experience uses one free-form input: users can type a request or dictate into the field using their phone keyboard's microphone.

## Current capabilities

- Turn one written or dictated request into a clearer, structured prompt using a local template.
- Preview the articulated prompt as the user types.
- Copy or share the result through the browser/Android share sheet.
- Save up to 30 drafts in the current browser's local storage.
- Load and delete saved drafts.
- Install as a PWA where the browser supports installation.
- Static deployment to GitHub Pages.

## Important limitation

The current articulation step is deterministic and runs in the browser. It does not call an AI model, interpret meaning with an LLM, or require a provider/API key. The user can share the resulting prompt with an installed AI app. Native keyboard dictation is provided by the Android keyboard/browser, not by a separate speech-recognition service inside this app.

## Privacy and limitations

- No account, backend, analytics, AI provider, or API key is used.
- Drafts are stored in local browser storage and are not synchronized across devices.
- Clearing browser/site data can remove saved drafts. Back up important drafts separately.
- Sharing hands text to another installed app; it does not create an automatic agent connection or guarantee a response hand-back.
- Google Fonts is an external network request for typography. The app remains usable if fonts cannot load.
- Do not enter confidential or sensitive information unless you understand the destination app's privacy terms before sharing.

## Local development

Requires Node.js 22 and npm. Direct dependency versions are pinned in `package.json`. Generate and commit a `package-lock.json` during the first dependency install, then use `npm ci` in CI.

```bash
npm install
npm run dev
```

## GitHub Pages deployment

1. In repository Settings → Pages, choose **GitHub Actions** as the source.
2. Ensure Actions are enabled for the repository.
3. Push a commit to `main` or run the deployment workflow manually.
4. Expected URL: https://francois-ef-webops.github.io/prompt-articulator/.

Review GitHub Pages' current acceptable-use and commercial-use terms before using it as the primary host for a commercial SaaS or transaction-oriented service.

## Planned, not implemented

- Actual AI-based articulation through a user-selected provider.
- User-selected local AI/model execution.
- Provider adapters and secure server-side execution.
- Native Android AppFunctions integration.
- Native Android APK/AAB packaging and signing.
- Cross-device synchronization and accounts.

No API credentials or signing keys belong in this public repository.


## Standalone Android APK

The Android project wraps the same React/Vite application in a native Android WebView. The production web build is copied into the APK, so the installed app does not need the website or an internet connection to run. Android's system WebView remains a platform component. The Android wrapper has no Internet permission and blocks non-bundled web requests.

The Android wrapper provides native clipboard and Android share-sheet actions. Draft history remains in the app's local WebView storage on that device.

The website includes an **Download for Android** link. It points to the latest signed GitHub Release, so the public download address remains stable as new app versions are published. Once the release signing secrets are configured, changes to the app merged into `main` automatically build and publish a new versioned APK.

### Build a test APK

The repository's **Build Android APK** GitHub Actions workflow creates a debug-signed APK artifact for installation testing. A debug APK is for testing, not public distribution. A separately generated, securely stored release signing key is required before publishing a customer download.

See [ANDROID_BUILD.md](ANDROID_BUILD.md) for the build and release process.
