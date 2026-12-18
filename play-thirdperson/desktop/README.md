# Gaslamp desktop client

Electron shell with **login / create account** (same Gaslamp accounts), then a picker for **Orbs 1** or **Orbs 2**.

- Orbs 1 → https://gaslampandtheorbs.co.uk/
- Orbs 2 → https://rock-tempest.pages.dev/play

## Dev

```bash
cd play-thirdperson/desktop
npm i
npm start          # live sites (requires login)
npm run start:local  # Orbs 2 :5174 · Orbs 1 :5173
```

On the **login screen**, pick **Orbs 1** or **Orbs 2**, then sign in — it launches that game. **Game → Choose Orbs 1 or Orbs 2…** (Ctrl+O) switches anytime while signed in. **F11** toggles fullscreen. Menu → Logout returns to sign-in.

## Build Windows installer

```bash
cd play-thirdperson/desktop
npm i
npm run dist
```

Artifacts land in `desktop/dist/`:

- `GaslampOrbs2-0.1.0-setup.exe` — NSIS installer
- `GaslampOrbs2-0.1.0-portable.exe` — portable (no install)

Upload to [GitHub Releases](https://github.com/bradshafi-tech/gaslamp-familiar/releases), then the button on [`../public/download.html`](../public/download.html) points at latest.

On Windows without Developer Mode, `signAndEditExecutable` is already `false` so builds skip the winCodeSign symlink step.
