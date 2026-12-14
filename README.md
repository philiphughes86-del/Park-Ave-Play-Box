# Park Ave Play Box

Family game night hub. The desktop launcher installs the verified `multiplayer-lan` branch. Personal profiles, family statistics, voice banks and household packs stay local.

Use **Launch Play Box.bat** on Windows or run `node server.js` with Node 22 or newer. See [LAN testing](LAN-TESTING.md) for setup and [the handover](PROJECT-HANDOVER.md) for development history.

## Where files belong

- `games/<title>/` contains game engines, multiplayer adapters and browser code. Dice Bluff is retained for tests and existing saves.
- `assets/`, `avatars/` and `dialogue/` keep their existing paths. Adventure MP3 effects belong in `assets/sfx/adventure/`.
- `tests/` holds the development suites. Run `node dev-tools/lan-preflight.cjs` from a source checkout. Add `--browser` with Playwright and Chromium installed.
- `docs/`, `design/` and `audits/` contain project records and design work.
- Shared services and startup files stay at the root. The installed updater runs `launcher.test.js` before applying an update.

On managed startup, unchanged legacy game and test files from build 185c2d8 move into `.playbox-updates/flat-layout-*`. Modified files stay in place. To recover a previous layout, stop the launcher, restore the matching application backup and copy the archived root files back. Keep a separate backup of private data and local art. The updater only backs up application files.
