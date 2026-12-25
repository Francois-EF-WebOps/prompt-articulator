# Build status

- [x] React + TypeScript + Vite scaffold
- [x] Single free-form request input (typing and native keyboard dictation)
- [x] Local deterministic prompt articulation template
- [x] Live articulated prompt preview
- [x] Local-only draft history
- [x] Copy and Android/browser share handoff
- [x] PWA manifest and service worker
- [x] GitHub Pages Actions workflow
- [x] Privacy/security starter documentation
- [ ] Generate and commit npm lockfile for reproducible CI
- [ ] Browser/device testing on target Android phone after this UI change
- [ ] Add automated tests
- [ ] Evaluate commercial hosting requirements before any commercial service launch

The current articulation step is a local template, not an AI model. Native keyboard dictation is handled by the user's Android keyboard/browser.

- [x] Minimal Android WebView wrapper added on a separate feature branch
- [x] Android build uses bundled Vite assets and skips PWA service-worker registration
- [x] Native clipboard and Android share-sheet bridge added
- [x] GitHub Actions Android debug build validation (run #10 succeeded)
- [x] Install and basic operation test on a physical Android phone (user confirmed working)
- [ ] Verify offline operation on a physical Android phone
- [ ] Generate and securely back up the permanent release signing key
- [x] Add website Android download section pointing to the stable latest-release URL
- [x] Add automatic signed-release workflow for app changes merged to main
- [ ] Configure GitHub Actions signing secrets and publish the first signed release
