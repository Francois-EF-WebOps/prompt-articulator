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

## Ownership and reuse

Copyright © 2026 François-EF-WebOps. All rights reserved.

This repository is publicly visible for inspection. It has no open-source licence. GitHub's platform terms may permit viewing and forking the repository, but no general permission is granted to reuse, modify, redistribute, rebrand, or commercially exploit the project code, name, or original assets. Contact the repository owner for permission. This notice does not limit rights that cannot be restricted under applicable law.
