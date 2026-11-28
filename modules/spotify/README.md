# Spotify module

Lets Jarvis control Spotify: play, pause, skip, volume, shuffle, queue,
switch device, and say what is playing. Playback control needs Spotify Premium.
If no Spotify device is online, the tool opens the Spotify desktop app on the host.

OpenJarvis's own Spotify connector only reads recently played tracks into the
knowledge store. This module is separate and does not replace it.

## Setup (host)

1. In your app at https://developer.spotify.com/dashboard, add the Redirect URI
   `http://127.0.0.1:8888/callback` (Settings > Redirect URIs) and tick "Web API".
2. Run `scripts\setup-spotify.ps1`. The first run creates `modules\spotify\.env`;
   put your app's **Client ID** in it (no secret needed, sign-in uses PKCE).
3. Run `scripts\setup-spotify.ps1` again. A browser opens; log in to Spotify and approve.
4. Run `scripts\register-tools.ps1` and restart OpenJarvis.

Tokens are stored in `~/.openjarvis/connectors/spotify-control.json` and refresh
automatically. Delete that file to sign out.

## Tools

spotify_now_playing, spotify_play, spotify_pause, spotify_next, spotify_previous,
spotify_volume, spotify_shuffle, spotify_queue, spotify_devices, spotify_transfer,
spotify_recent.
