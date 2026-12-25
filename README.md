# Prompt Articulator

A local-first, Android-friendly prompt articulation app. The core experience uses one free-form input: users can type a request or dictate into the field using their phone keyboard's microphone.

## Current capabilities

- Preserve the original wording while suggesting a provisional task category.
- Detect selected goals and explicit constraints, and recommend clarification for selected ambiguities.
- Build task-specific structured requests for fitness, software, research, writing, planning, troubleshooting and creative work.
- Preview the articulated prompt as the user types.
- Copy or share the result through the browser/Android share sheet.
- Save up to 30 drafts in local storage on the current device.
- Load and delete saved drafts.
- Install as a PWA where the browser supports installation.
- Install the standalone Android app from the download link below.

## Important limitation

The articulation engine is deterministic and runs locally. It uses transparent keyword rules, not an AI model. Classification and detected goals are provisional; the engine can miss nuance, synonyms, negation, multilingual wording and context. It preserves the original thought, surfaces selected constraints and ambiguity, and generates task-specific instructions. It does not claim human-level semantic understanding or require a provider/API key. The user reviews the prompt and shares it with an AI app of their choice. That external app handles the response. Native keyboard dictation is provided by the Android keyboard, not by a separate speech-recognition service inside this app.

## Android download

The standalone Android app bundles the web application inside a native WebView. After installation, the core app works offline and does not require the website, an account, a backend, or an AI API key. Android System WebView remains a platform component. Drafts stay on the device.

Download the latest signed APK:
https://github.com/Francois-EF-WebOps/prompt-articulator/releases/latest/download/Prompt-Articulator.apk

The download becomes available after the permanent release signing key is configured and the first signed release succeeds. Future app changes merged into `main` publish a versioned release and checksum automatically.


### Opt-in Android updates

- Updates are checked only when the user taps **Check for updates** inside the Android app.
- The app contacts the official GitHub Releases API and shows the published version and release notes.
- No APK is downloaded until the user chooses **Download update**.
- The downloaded APK is checked against the SHA-256 checksum published with that release before Android's installer is opened.
- Android validates package identity and signing-certificate compatibility. If the package or signing key does not match, Android rejects the update; the app does not uninstall itself or replace the installed app with a different package.
- Declining or cancelling leaves the installed version in place. Local drafts remain in the app's existing WebView storage.
- Android may require the user to allow Prompt Articulator to request APK installation. This permission is used only after the user chooses to install an update.
- The app keeps one stable release application ID: `com.francoisefwebops.promptarticulator`. The separate `.debug` package is a developer build only, not another production release. Android manufacturer clone-app features and separate Android profiles are outside the app's control.

The update check adds Android network access for the native update client only; the WebView continues to block non-bundled web requests. The core articulation and draft workflow remains offline-capable.

## Privacy and limitations

- No account, backend, analytics, AI provider, or API key is used.
- Browser/PWA drafts are stored in that browser's local storage; Android drafts are stored in the app's local WebView storage. They are not synchronized across devices.
- Clearing browser/site data or uninstalling the app can remove saved drafts. Back up important drafts separately.
- Sharing sends text to another installed app; it does not create an automatic agent connection or guarantee a response hand-back.
- The web version may request Google Fonts for typography. The Android app bundles its own application assets and blocks non-bundled web requests.
- Do not enter confidential or sensitive information unless you understand the destination app's privacy terms before sharing.

## Local development

Requires Node.js 22 and npm. Direct dependency versions are pinned in `package.json`.

```bash
npm install
npm run dev
```

## GitHub Pages deployment

The public web app is hosted at:
https://francois-ef-webops.github.io/prompt-articulator/

Review GitHub Pages' current acceptable-use and commercial-use terms before using it as the primary host for a commercial SaaS or transaction-oriented service.

See [the articulation engine design and limitations](docs/ARTICULATION_ENGINE.md).\n\n## Planned, not implemented

- Actual AI-based articulation through a user-selected provider.
- User-selected local AI/model execution.
- Provider adapters and secure server-side execution.
- Native Android AppFunctions integration.
- Cross-device synchronization and accounts.

No API credentials or signing keys belong in this public repository.

## Ownership and reuse

Copyright © 2026 Essaï Finley François. All rights reserved.

This repository is publicly visible for inspection. It has no open-source licence. GitHub's platform terms may permit viewing and forking the repository, but no general permission is granted to reuse, modify, redistribute, rebrand, or commercially exploit the project code, name, or original assets. Contact the copyright holder for permission. This notice does not limit rights that cannot be restricted under applicable law.
