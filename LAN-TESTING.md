# Park Ave Play Box — LAN multiplayer test build

Updated Survey Says! v0.21.1 preview, with a shared Survey Says! server and independent TV, host and player devices. Use the LAN branch for independent-device testing; GitHub Pages is the separate offline simulation.

## Quick start on a Windows PC

1. Install Node.js 22 LTS or newer, if needed: https://nodejs.org/
2. Download the **multiplayer-lan** branch as a ZIP: https://github.com/philiphughes86-del/Park-Ave-Play-Box/archive/refs/heads/multiplayer-lan.zip . Extract the folder.
3. Double-click **Start Play Box.bat**. Alternatively open a terminal in the folder and run `node server.js`. No npm install or external packages are required to play.
4. In a browser on the PC, open **http://localhost:8080**.
5. On your phone, connect to the same home Wi-Fi and scan the QR code displayed in the TV lobby with your camera. Alternatively, open the printed LAN URL. If the PC has several local network adapters, use Other network on the TV to switch the QR address or enter the correct printed address manually. The QR is generated locally, contains only the LAN address, and disappears during play and How to Play.

If Windows Firewall asks, allow Node.js on private networks only. Guest Wi-Fi, AP isolation, VPNs and public-network firewall profiles can block local connections. Keep the terminal running. Ctrl+C stops the server. Do not port-forward or expose the preview to the internet.

## First physical test: one PC and one phone

- PC: select **Party host**, enter a name, and join. This is the main screen plus host controls.
- In the host lobby, untick **Party host also plays**.
- Phone: select **Player**, enter a different name and avatar, and join. The PC should show that player immediately.
- Add one or three bots from the PC to make two or four contestants in total.
- Try a vote, an emote and a game selection change. The phone should track the host's selected game. Select Survey Says! again.
- Choose **Game settings**, Quick (3 rounds), automatic presenter, random teams. For the very first functional test, untick pacing and sound to accelerate play. Leave the finale enabled if time permits.
- Select **Start match**, then **Start show** on the PC. The phone should show only its own player's actions (no player-switching dropdown).
- Play the game: buzz when nominated, submit an answer when it is your turn, play/pass, steal suggestions and Big Money. The PC host reveals remaining answers and advances rounds. Finish and return everyone to the lobby.
- If the phone refreshes or briefly drops Wi-Fi, reopen the same tab/address; its session and assigned player should resume.
- Open Glory from the lobby. Completed matches are saved to `lan-history.json` on the PC. Unfinished matches do not count.

## Alternative TV setup

To use the PC as a **display-only TV**, choose TV display there instead. On the phone, choose Party host, leave Party host also plays enabled, and add bots or extra phones. This makes the phone both host/controller and contestant. In a multi-person household, one host can operate a separate phone or laptop while everyone watches the TV. Every additional phone selects Player and receives its own controls.

The lobby supports up to eight contestants (including the host if they play), plus a non-playing party host and up to three TVs. Bots occupy contestant slots. TV devices cannot submit answers or change game state.

## Survey Says! v0.21.1 physical test (PC as TV, phone as host/contestant)

- Download a fresh LAN ZIP, extract to a new folder, and start the BAT file. Preserve any existing local history file if desired. Keep the PC and phone on the same home Wi-Fi.
- PC: open localhost:8080, choose TV display, join, use F11 full screen at the normal 2560×1440 resolution. Enable sound on the TV if prompted. Phone: open printed LAN URL, select Party host, leave host also plays checked, add three bots for four contestants (or one bot for quick 1 vs 1).
- Select Survey Says!, check lobby logo, votes/emotes and demo stats. Open How to Play on the phone; change pages and close, checking shared TV.
- Start with Demo pack, quick three-round match, automatic presenter. Turn pacing/voice/sound ON for the presentation pass; test first/second face-off, play/pass, timeout, duplicate strikes, steal, longest suggestion list, mystery prize if found, Double Up and last-round narration.
- Check TV never scrolls and all essential content fits including the full answer board, score rails, subtitles, suggestion pages, prize reel, Big Money grid, awards and lobby. Check smaller browser-window heights, if possible; note any text that is too small or clipped. On phone, check input/submit/countdown with keyboard showing; no horizontal scrolling or player switching.
- Refresh the phone mid-turn, then reconnect Wi-Fi briefly and check identity/team/turn. Try a deliberately late answer; should be rejected. Finish the match and check shared demo cash, awards, lobby stats and crown. Restart server and verify saved history persists.
- For a larger team, add five or seven bots; check highest scorer is captain and default finalists auto-confirm if the captain does not respond in 30 seconds. No production content needed for these checks.

## Private Survey Says! content packs (optional; do not open the JSON if playing)

The production pack ZIP is delivered separately and never committed to this public repository. Extract its **survey-private-packs.json** into the same folder as server.js on the PC; restart the server. Game settings shows Everyday, Christmas and Mixed once the file validates. The default is Demo (small repeatable test questions); Quick Start also remains Demo. Do not use private packs for the functional test if you want to preserve the surprises. Values are authored fictional survey scores, not survey research.

Private questions are loaded only on the server, not served as files to clients. Only pack labels/counts and required role-specific game output leave the server. The local **survey-pack-usage.json** file tracks reserved question IDs across restarts, so the next match draws unused questions until a pack cycle is exhausted. Abandoned matches also reserve selected questions. Keep both private files out of public repositories; anyone with access to the laptop files can inspect them. Demo/production Survey Says! lobby records are filtered by the last selected content mode. Account-level secure identity and fully unified production Glory remain release work.

## Additional acceptance checks

- Real phones receive different controls depending on team, player, phase and role.
- Two players buzz almost simultaneously: the server accepts the first valid arrival only.
- A player cannot submit another player's answer, change teams mid-game, impersonate the presenter, or advance the show.
- During a steal, only the stealing team adds suggestions and only the captain locks a final answer; the original design shows suggestions on the TV.
- Finale answers remain hidden from other devices until the appropriate reveal.
- Match scores, prizes, awards and completed history agree across devices.
- Reload a device during the match and confirm its identity, team and current turn are retained. Inactive devices are marked offline after 15 seconds, but active-match identities are retained. In the lobby, sessions expire after ten minutes.
- Restart the server after a completed game: completed history remains, lobby sessions and live matches reset.

## Automated tests

`node --check server.js`, `node --check games/survey/survey-engine.js`, `node --check lan-client.js` and `node --test tests/lan.test.js` run without dependencies. The optional CI browser suite uses Playwright/Chromium to open separate browser contexts. See GitHub Actions for actual results. Browser automation is not a substitute for checking your home network, mobile touch interaction, timing or TV presentation/audio.

## Implementation and limitations

- Private, trusted home LAN only. One in-memory party, with stable session tokens, server-authoritative rules, and revisioned polling (approximately 0.5 seconds in the lobby and 0.18 seconds in matches, plus network/processing time). Buzzer order uses first valid server arrival, not a client-supplied timestamp. No port forwarding.
- The server runs the existing Survey Says! rules in a browser-free context and sends rendered, role-specific HTML and public metadata rather than the full match object. Live HTML does not include the server's question/answer banks. The offline browser-only preview is still available separately and contains its existing fixtures.
- Live mode uses built-in demo questions unless a valid private Survey Says! pack is installed and selected; locally edited offline Create questions are not automatically imported. The LAN Glory screen is shared and simplified; records are aggregated by display name (case-insensitive), not authenticated accounts. Use consistent unique names. The latest game's winner crowns use saved winning-team records. `lan-history.json` is excluded from Git.
- Host/TV audio cues are played on the TV if present, otherwise the host. Exact narration duration, browser audio permissions and screen-awake support vary by device; verify them physically. Multiple TVs may play audio independently.
- The server is not intended for untrusted or public networks. No accounts or PIN/room code. A player joining while a match is in progress must wait in the lobby after the match, or reconnect with an existing session.
- The active match is not persisted across host server restarts. If a player disappears during a no-time-limit action, reconnect that player or use the host's End match control. The full Glory UI, reusable abstraction for future games, and polish are still follow-up tasks.

## Developer contract

POST /api/join (role, name, avatar); GET /api/state (Bearer token); POST /api/action (Bearer token and typed command). The server validates actor, role, match ID, phase, serial, round, finale index, deadline and suggestion-list revision as applicable. It derives player identity from the session rather than trusting phone-supplied indexes.

## Optional shared experience preview

- Host: open **Presenter voice** in the lobby, select a voice, and save or preview. Defaults: Survey Says! George; Cards of Stupidity Fable. The catalogue also reserves Emma for Don't Be a Sheep, Daniel for The Traitors and Lily for The Great Journey when integrated. Overrides apply to the selected game in the current server session.
- Optional Kokoro: install Python 3.11 or 3.12, run **Install Kokoro Voice.bat** once (downloads dependencies and the upstream model and voice files), and restart Start Play Box.bat. No Python is needed for the original browser-voice mode. Models stay on the PC; no cloud API or API key. See https://github.com/thewh1teagle/kokoro-onnx. Windows setup and actual neural audio have not yet been verified. Late or unavailable voice falls back to the browser. Cue timing remains unchanged; test audio/subtitle synchronisation and performance before release.
- Eligible players receive a visual action banner and one brief vibration if supported. A per-device Turn vibration toggle is available in the lobby and on player screens. No vibration guaranteed during device sleep or on unsupported browsers (including ordinary iOS Safari).
- TV gets subtle drifting particles respecting reduced motion and game animation settings. Top-right Waiting for Host is driven by actual host-controlled game phases; Cards normally auto-advances. Recheck TV layout at required sizes.

## Optional Chatterbox Turbo / private Voice Studio prototype

Kokoro remains unchanged. On Windows, run `py install 3.11` in Command Prompt if Python 3.11 is absent; then run **Install Chatterbox Voice.bat** from the LAN folder. This installs the pinned chatterbox-tts package in its own environment, downloads the models, and checks that the model loads offline. Several GB of disk space may be needed; Windows installation and inference are not yet verified on the target PC. After restart, open http://localhost:8080/admin/voices on the PC itself. The studio is loopback-only and unavailable during a match. Import a permitted WAV, enter a name, generate a preview and listen. Assign it as the Gameshows host if satisfactory. Per-game host selection overrides that default for the current server session. Custom profiles and the gameshow assignment persist in private-voices/; back up that folder privately. Never commit private voice samples. For live cues Chatterbox gets a short time budget; slower/missing audio falls back to Kokoro and then browser voice. Generated clips are cached in memory; a successful preview does not prove fast live synthesis. The existing narration timers are unchanged. Benchmark and rehearse before Christmas. The shared named introduction requirement is separate game work.

### Voice Studio generation progress

The preview panel now displays the actual Chatterbox worker stage, CPU/CUDA mode when known, elapsed time and local-server connection status. The moving bar is indeterminate (not a guessed percentage). First requests load the model; subsequent requests can reuse the warm worker. A preview has a five-minute timeout; errors are visible and the next request may restart the worker. This does not increase the live game narration deadline. To update an existing installed PC, stop the server and overwrite only the application source files from the new ZIP in the existing folder. Keep `.voice-venv`, `.chatterbox-venv`, `voice-models`, `chatterbox-models`, `private-voices` and local game history/private packs. Restart and refresh Voice Studio. No model reinstall is needed.

### Presenter management and audio onset

Voice Studio lists saved presenters with duplicate names numbered in import order and marks the assigned gameshow host. Remove requires confirmation and is blocked during gameplay or active Chatterbox generation. The selected imported reference is deleted, its assignments cleared, and its in-memory generated clips invalidated; the original WAV outside Play Box is unchanged. New Chatterbox generations include 450 ms of leading silence to help audio output wake up. This is a mitigation, not a repair for speech missing from synthesis; audition the same clip twice and check another output if onset is still cut off. Restart the server after updating; no model or Python reinstall is necessary.

### MP3 references and removal feedback

Voice Studio accepts WAV and MP3 files up to 8 MB. Chrome/Edge decode MP3 locally and convert it to mono 24 kHz PCM WAV (maximum converted duration 120 seconds); the server still stores WAV only. No FFmpeg or Python reinstall required. Remove confirms the server's exact removed ID and immediately renders its returned library, with status next to the removal buttons; failure messages appear there too. Removal is blocked during a match or active voice generation. Return to the lobby, then refresh the list after generation ends. The library is stored in private-voices; back up that folder before updating. The original audio file outside Play Box is untouched.

### Voice Engine 2.0 pilot

Local Voice Studio > Game Voice Builder: select Survey Says!, save required Voice 1 and optional different Voice 2, generate missing dialogue, audition each clip. Only the selected game manifest is built. Other games can save assignments but have no bank until their script is registered. Stop after current clip; resume by generating missing dialogue. New clips have a one-second leading pad. Keep private-voices (including banks-v2) across updates. During Survey Says' intro the selected question/finale prompts are queued locally; validated submissions queue the exact spoken acknowledgement immediately. At cue selection a ready exact clip takes precedence, then an available same-presenter generic line for supported contexts, otherwise the exact subtitle remains and browser speech is the emergency path. No playback request waits for live Chatterbox generation in the pilot. Paced prepared lines use WAV length plus a bounded transition margin. Full script coverage, richer lookahead, playback acknowledgements, all other game integration, and physical audio verification remain release gates.

For the pilot, match intro shows question preparation counts (the host may start early using fallback); ongoing development bank batches must finish or stop before match start. The first cached suspense line gives the submitted-answer acknowledgement extra GPU time before its selection. Bank clip preview uses the local admin audio route. No full production-content bank generation, playback completion acknowledgements, or all-game script migration in this pilot.

### Voice Studio two-tab workflow

The server creates/reads `Voice Samples` inside the application folder (or the path set in PAV_VOICE_SAMPLES). Only local admin can enumerate/read compatible WAV/MP3 files up to 8 MB. Browse/import remains available. Import creates a saved reference; audition or rename it and remove if unsuitable. Game Voice Packs uses a draft Voice 1 / optional Voice 2; Generate missing covers both slots. Save to game publishes only when all current manifest/content clips are ready. Existing active assignment remains until publication. The checklist includes Survey Says demo/private question and standalone answer clips; script updates are picked up on restart. Banks remain in private-voices/banks-v2; back up both private-voices and Voice Samples. Category assignment and phone/lobby voice override are retired. Cached speech does not require installed AI. Live input generation is an optional admin setting, off by default; predictable missing speech is never synthesized by the game playback endpoint. Survey Says still has incomplete dynamic/fixed dialogue coverage, and other games await migration; exact-text browser fallback is used on missing cues. Physical playback and release readiness remain unverified.

### Pronunciation and source sample management

Voice Studio defaults to unused samples, with Imported and All filters. Raw source SHA-256 identifies a recording independent of filename; existing WAV references are matched by their saved bytes, but older MP3 imports without source metadata may require reimport. Original files are never removed. Dictionary rules are global or presenter-specific (specific wins), case-insensitive and whole-word/phrase, applied once and saved privately. Edit speech on a game line for an exact spoken-text override; Reset speech returns to dictionary. Identical subtitle/voice/slot combinations share audio and override. Preview uses draft rules; game runtime uses published pronunciation snapshots. Changed spoken text has a new cache key, so previous WAVs remain playable until the revised game pack is published. Regenerating identical spoken text still replaces that same WAV; audition before forcing regeneration. Unchanged historical cache keys are reused. No automatic batch is started by dictionary edits. Test by building a clip, changing a rule, checking only affected rows, generating and publishing, and verifying after restart. Real Chatterbox pronunciation remains subjective.

### Windows desktop launcher (v1)

Double-click `Launch Play Box.bat` from the existing application folder on the desktop (Windows PowerShell 5.1 and Node.js 22+). The native control centre starts Node in the background, shows LAN URLs, player/display counts, actual generator detection and server logs. Open the selected LAN address on the laptop or phone and choose the existing Display / Player / Host role. The desktop remains the server. Games Night mode is the default and disables manual restart; Development enables explicit restart when idle. The server independently rejects managed stop during a match or audio generation. Closing asks to stop safely. No automatic restart, updater or executable installer yet. An already running legacy server is detected but cannot be killed by the launcher; close its original console once before starting from the launcher. Existing Start Play Box.bat remains a fallback. No files are relocated or reinstalled. Idle restart clears current lobby sessions; players must rejoin. Keep the desktop awake and permit Node.js on the private home network only. Windows UI runtime still requires physical verification.

### Launcher v2

The native WPF dashboard replaces the first WinForms utility. The original startup error was caused by script-scope state names being reused for UI controls (`$logs` and `$mode`), overwriting a filesystem path and mode value. V2 separates all UI controls into a dedicated map and all state into distinctly named variables. It shows server, device and voice status, private LAN URLs and a locally generated QR (no external service), grouped tools and mode controls. The Windows CI smoke test constructs the actual XAML interface, launches a real Node server on a temporary port, exercises Games Night and Development mode, restarts, then safely stops. No packaged executable or in-app updates yet. Check physical scaling, firewall and phone QR access on your own PC.

### Launcher v3

Compact no-scroll dashboard, 640 x 320 minimum logical window size, proportional scaling. The managed server uses a dedicated Node entry point with explicit process environment and file logging, no child console, IPv4 localhost status polling and retained process handle. Startup failures appear in the footer and launcher-logs/server-error.log. Full status message is available on hover. Windows smoke test prints logs on timeout. Verify real desktop launch and QR legibility at minimum size.

### Local branding assets

Place `PAPB.png`, `APP.png` and optionally `APP.ico` in the existing installation's `Logo` folder. These are optional local files and are not overwritten by this code update. The full logo appears in the browser header and the TV/host lobby stage; the original individual game art stays unchanged. The launcher header uses the full logo, its title bar uses the ICO (PNG fallback), and browser pages use the app favicon. Missing files fall back to existing text branding. Only the exact named branding files can be requested via HTTP. Test both installed and missing assets, TV fit, and launcher title bar after restart.

### Launcher emergency shutdown / lobby branding

END ALL is a local, confirmed emergency action. It identifies the managed child, Node entry points with absolute paths in this installation, and the configured listening PID verified by the Play Box status endpoint. It force-terminates those process trees only, never all Node processes or arbitrary port owners. Legacy relative-path servers that cannot be positively identified are left alone. Emergency shutdown interrupts active matches and pending voice generation; normal Stop remains preferred. New launches use absolute entry paths. After ending the old server, Start loads the latest code; refresh all browsers. The TV and player lobby explicitly render the local PAPB logo and browser tests decode an actual image on both.

### Branded launch shortcut

The launcher creates `Park Ave Play Box.lnk` beside the batch file automatically when opened. Use that shortcut thereafter; it uses local `Logo/APP.ico` when available. The batch file remains a fallback. The shortcut may be copied to the desktop; it references the current installation's absolute paths. After END ALL, Start checks that the configured port can be bound before spawning Node, and reports a busy port rather than immediately launching a conflicting server. CI checks shortcut creation and a fresh start following emergency shutdown. The local server log showing only the launch line does not establish the cause of any earlier exit.

### Automatic party host

LAN joins show Player and TV display only. First real player becomes host (TVs and bots cannot). Host controls are authoritative server roles; a brief disconnection retains the role for 45 seconds. When the host leaves or stays offline beyond the grace, the earliest connected player takes over. The old host can reconnect as a player. A host can pass control in the lobby; non-hosts cannot transfer it. The old host role request is retained for legacy clients/tests, but only the first can use it. Active match participant identities remain frozen and admin authority follows the role. Verify mid-match recovery and full-capacity transfers physically. The offline GitHub Pages demo keeps its existing simulated roles.

### Launcher updates (V5)

Updates checks the public GitHub LAN branch head and requires a successful LAN networking workflow at that exact revision. Development mode checks once on selection; Games Night does not automatically check/install. Install is explicit, idle and no connected devices, managed server or stopped. The launcher shuts down safely and a separate helper downloads the pinned SHA, stages allowlisted source/runtime assets, checks Node syntax, staged server tests and PowerShell syntax, backs up overwritten source files and applies the update. On copy or pre-relaunch failure it restores changed files; backup is retained under .playbox-updates. No local voice, model, logo or player-data directories are replaced. No arbitrary cleanup/deletion of obsolete files. New source folder types need inclusion in the allowlist. First manually installed build has no installed SHA marker, so one repeat install may be offered. Network failures leave current code unchanged. This is not a signed installer and trusts the project repository; no unattended installation or updates during gameplay. Test on real PC, including failed download and rollback. CI runs the helper's protected-path and rollback self-test, not the live GitHub download.

### Seamless lobby maintenance

An approved update may stop a managed idle lobby even with players/displays connected. The server saves a private one-shot handover with the original session tokens, roster, host, votes, selected game and bot/guide settings, emits maintenance for 1.2 seconds, then shuts down. Browsers retain tokens and poll until the replacement server answers, then reload application files and restore the lobby. Update download/copy failures reopen the existing build after rollback. Handover is excluded from Git and static routes. Development mode permits explicitly approved mid-game updates; Games Night still blocks them. Active save compatibility uses game versions and a conservative rules-source fingerprint. Unsupported narration/animation checkpoints or mismatches return everyone to the lobby, retaining sessions. This is an update handover, not automatic crash recovery. This is not persistent crash recovery.

Game checkpoint smoke tests: `node --test tests/game-save.test.js` covers committed Adventure actions, Sheep private answers and post-score review, Cards private deck/hand/timer, Survey stable round and incompatible-version fallback. These are synthetic same-version round trips, not historical migrations; retain versioned synthetic fixtures before declaring cross-version compatibility. Narrative transitions without reconstructable callbacks intentionally fall back. No continuous crash autosave or suspended-game library yet.

### Launcher 06 hotfix

Restores missing Updates button click wiring and enables TLS 1.2 for GitHub requests. Explicit update checks show a dialog for up-to-date, failed/pending verification and network errors. The Windows smoke test raises the WPF Click event on the actual Updates control and asserts that the handler executes (network/download is intentionally bypassed in this test). Existing Launcher 05 installations need a one-time manual launcher repair before they can self-update.

### Launcher 07 inventory

Resizable 1180x780 default, 1000x680 minimum. The local inventory shows source-derived component hashes, declared game release versions, source-change dates and local voice draft/published counts. First observation uses installed file modification dates; subsequent unchanged hashes retain the previous date. Counts are file presence checks, not WAV integrity tests. No voice scan occurs during a live match or generation; refresh every two minutes when idle or manually. GitHub checks at startup and every five minutes in an independent runspace; a green button indicates a verified revision different from the recorded installed SHA. Manual ZIP installations may leave the SHA marker unknown or stale. No automatic install. GPU readiness remains evidence-based; no test is forced merely to populate the dashboard.

### Launcher 08 inventory polish

Games, Systems and Server / Launcher filter buttons display a single explicitly-columned star-width DataGrid (no row headers or filler column). Voice pack column appears only for games. Health dots distinguish installed/available/running, attention/unverified, and missing/stopped; they are not an assertion of complete gameplay testing. Voice pack states distinguish presenter not assigned, not generated, partial, ready to publish and published. Avalie's Adventure does not currently consume voice packs during LAN gameplay. ASCII status text avoids Windows PowerShell 5.1 encoding artefacts. Inventory checks required local source files, not merely whether a component has some files. Windows smoke test clicks all three tabs, checks row counts and visibility and verifies running server health; a Node test covers missing files.

### Survey answer submission regression

The phone now disables Send while an answer request is outstanding, preserves the draft on failed/blocked submissions, and tags its form with the server action window. The browser test checks the exact turn, waits for the POST acknowledgement and verifies the authoritative revealed answer; it deliberately delays one phone reply until the TV has revealed the answer to cover the race. No rule or timer changes. The historical timeout alone did not establish a unique root cause.

### Launcher 09 update status

The status strip shows the last completed check (local time), live countdown and elapsed progress, plus separate current/available/pending/failed/network-error states. Development polls 60 seconds after a completed check, Games Night 300 seconds. Switching modes recalculates from the last completed check. Check now performs a read-only background probe; Updates still revalidates the exact revision and requires installation approval. A separate one-second dispatcher timer updates the countdown. Checks pause for server shutdown or installation. The WPF smoke test exercises state labels, countdown, mode intervals and the Check now click using synthetic results, not live GitHub network calls.

Launcher 09 countdown hotfix: treat the initial/unset deadline as due now before converting seconds to Int32, and cap any future deadline to the configured polling interval. Windows smoke test explicitly renders the unset deadline before switching modes.

### Voice Studio advanced Turbo settings

Preview-only tuning exposes temperature, top-p, top-k and repetition penalty, with bounded validation on Node and the Python worker. Existing presenters use the previous default model call. Saving a tuned presenter creates a separate ID and private copy of its reference, inheriting presenter-scoped dictionary rules; existing published assignments and cache keys on disk are not changed. New variants use their saved settings for previews and game pack generation. Preview cache includes settings. Exaggeration and CFG are not exposed because Turbo ignores them. Automated tests cover validation, persistence, assignment preservation and worker messages with a mocked worker; real model sound quality and installed 0.1.7 parameter support require a local audition. No model install/download changes.
