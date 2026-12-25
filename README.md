# Prompt Articulator

A local-first, Android-friendly prompt articulation PWA. This is an early prototype, not an AI model or autonomous agent.

## Current capabilities

- Turn an objective and optional context into a structured prompt.
- Preview the result while editing.
- Copy or share the prompt through the browser/Android share sheet.
- Save up to 30 drafts in the current browser's local storage.
- Install as a PWA where the browser supports installation.
- Static deployment to GitHub Pages.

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
4. Expected URL: `https://francois-ef-webops.github.io/prompt-articulator/`.

The workflow builds with the repository subpath. Review GitHub Pages' current acceptable-use and commercial-use terms before using it as the primary host for a commercial SaaS or transaction-oriented service.

## Planned, not implemented

- Prompt quality evaluation beyond basic completeness indicators.
- User-selected local AI/model execution.
- Provider adapters and secure server-side execution.
- Native Android AppFunctions integration.
- Native Android APK/AAB packaging and signing.
- Cross-device synchronization and accounts.

No API credentials or signing keys belong in this public repository.
