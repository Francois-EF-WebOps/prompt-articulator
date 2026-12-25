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
- [ ] GitHub Actions Android build validation
- [ ] Install and test APK on a physical Android phone in airplane mode
- [ ] Generate and securely back up the permanent release signing key
- [ ] Publish a signed release APK and add its download link to the website
