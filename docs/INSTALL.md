# Installing and updating AlphaStream Intelligence (Windows)

## For users

1. Open the [Releases page](https://github.com/Steven-McQueen/jarvis-cfo/releases/latest) and download `AlphaStream-Intelligence-Setup.exe`.
2. Double-click it. Windows will probably show "Windows protected your PC" because the installer is not code-signed yet: choose **More info**, then **Run anyway**. (Signing needs a paid certificate; once we have one, the warning goes away. Until then the warning is expected and does not mean the file is damaged.)
3. Wait 10 to 20 minutes the first time. Setup installs the app, its own Python, Ollama (local AI models) and a small starter model. It needs an internet connection.
4. Open **AlphaStream Intelligence** from the desktop or Start menu. It also starts at login. Add your keys (FMP and others) under Settings > Finance.

No administrator rights are needed; everything is installed for your Windows account in `%LOCALAPPDATA%\AlphaStream Intelligence`. Your settings, keys, chats and models are kept in your user folder (`~\.openjarvis`, Ollama's own folder) and survive updates and uninstalling.

## Updating

- In the app: **Settings > About > Check for updates > Update now**. The app restarts by itself.
- Or run the new installer over the old one.
- Or run `scripts\update.ps1` (`-Check` only reports).

An update replaces the program files and refreshes packages. It keeps `~\.openjarvis\config.toml` (it never runs `jarvis init`), credentials, models, the finance `.env`, logs and the watchlist (stored per installation by its local user id). The old version number is saved under `backups\`.

## If you already have the parts

- Existing OpenJarvis config: kept as is. A new config is only written when none exists.
- Existing Ollama and models: detected; no second install, no model download when any model is present.
- A git clone (developer or host computer): `scripts\update.ps1` does `git pull --ff-only` and then `scripts\install-host.ps1`. The installer is for computers without a clone.

## For the maintainer

- A release is built by `.github/workflows/release.yml` when a tag like `v0.2.0` is pushed (or run it by hand to get a test build as a workflow artifact). It attaches `AlphaStream-Intelligence-Setup.exe`, `AlphaStream-app-win.zip` (what the updater downloads) and its `.sha256`.
- Set the repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (Settings > Secrets and variables > Actions > Variables) so the Finance UI is built with its public connection settings.
- The Finance backend needs a database connection (`DATABASE_URL`) in `modules\finance\backend\.env` on each computer. That file is never shipped; a new user creates it from `.env.example`.
- Code signing: buy or request an Authenticode certificate (or use Azure Trusted Signing), then add a signing step before the release step. Until then SmartScreen warns on first run.
