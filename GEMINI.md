---
description: KrilliEOn build and executable version-control rules
---

# KrilliEOn Executable Build & Version Control

Whenever you modify application code in `server/`, `client/`, or `shared/`:

1. Run unit/integration tests (`npm.cmd test`) and rebuild the frontend (`npm.cmd run build`).
2. **Always rebuild `KrilliEOn.exe`** using `node scripts/build-odg.mjs` (or `npm.cmd run build:odg`).
3. Never overwrite `KrilliEOn.exe` without archiving the previous version first: `scripts/build-odg.mjs` automatically saves the previous `KrilliEOn.exe` into a timestamped folder under `versions/<YYYY-MM-DD_HH-MM-SS>/KrilliEOn.exe` as local version control before writing the new `KrilliEOn.exe`.
4. Always stop any running `KrilliEOn.exe` instance before overwriting `KrilliEOn.exe` during a rebuild (e.g. via `taskkill /IM KrilliEOn.exe /F` on Windows, which `scripts/build-odg.mjs` handles automatically) so the executable is never blocked by `EBUSY`.
