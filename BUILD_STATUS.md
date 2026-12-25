# Build status

## Web application

- [x] React + TypeScript + Vite scaffold
- [x] Single free-form request input (typing and native keyboard dictation)
- [x] Local deterministic prompt articulation template
- [x] Live articulated prompt preview
- [x] Local-only draft history (up to 30 drafts)
- [x] Copy and browser share handoff
- [x] PWA manifest and service worker
- [x] GitHub Pages deployment
- [x] Privacy/security starter documentation
- [ ] Generate and commit npm lockfile for reproducible CI
- [ ] Add automated unit/UI tests
- [ ] Evaluate commercial hosting requirements before any commercial service launch

The articulation step is a local template, not an AI model. Prompt Articulator prepares text only; the external AI app handles the answer.

## Android application

- [x] Minimal Android WebView wrapper
- [x] Android build uses bundled Vite assets and skips PWA service-worker registration
- [x] Native clipboard and Android share-sheet bridge
- [x] GitHub Actions Android debug build validation
- [x] Physical Android installation and basic operation test (user confirmed)
- [x] Physical Android offline operation test (user confirmed)
- [x] Website download section points to the stable latest-release URL
- [x] Automatic signed-release workflow added
- [ ] Generate permanent release signing key and make two secure backups
- [ ] Configure four GitHub Actions signing secrets
- [ ] Run the first signed release workflow
- [ ] Verify the published APK checksum and signing certificate
- [ ] Install the signed release and test upgrade path on the target phone
- [ ] Confirm public download link serves the signed APK

## Release gate

The public Android download must not be described as available until the first signed release is published and verified. The debug APK is for testing only.
