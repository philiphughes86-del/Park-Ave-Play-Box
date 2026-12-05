# Park Ave Play Box — LAN multiplayer test build

Based on the v0.17.5 offline preview, with a shared Survey Says! server and independent TV, host and player devices. The GitHub Pages preview on the main branch is unchanged.

## Quick start on a Windows PC

1. Install Node.js 22 LTS or newer, if needed: https://nodejs.org/
2. Download the **multiplayer-lan** branch as a ZIP: https://github.com/philiphughes86-del/Park-Ave-Play-Box/archive/refs/heads/multiplayer-lan.zip . Extract the folder.
3. Double-click **Start Play Box.bat**. Alternatively open a terminal in the folder and run `node server.js`. No npm install or external packages are required to play.
4. In a browser on the PC, open **http://localhost:8080**.
5. On your phone, connect to the same home Wi-Fi and open the LAN URL printed in the server window (e.g. http://192.168.1.25:8080 — use your own printed address).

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

`node --check server.js`, `node --check survey-engine.js`, `node --check lan-client.js` and `node --test lan.test.js` run without dependencies. The optional CI browser suite uses Playwright/Chromium to open separate browser contexts. See GitHub Actions for actual results. Browser automation is not a substitute for checking your home network, mobile touch interaction, timing or TV presentation/audio.

## Implementation and limitations

- Private, trusted home LAN only. One in-memory party, with stable session tokens, server-authoritative rules, and revisioned polling (approximately 0.5 seconds in the lobby and 0.18 seconds in matches, plus network/processing time). Buzzer order uses first valid server arrival, not a client-supplied timestamp. No port forwarding.
- The server runs the existing Survey Says! rules in a browser-free context and sends rendered, role-specific HTML and public metadata rather than the full match object. Live HTML does not include the server's question/answer banks. The offline browser-only preview is still available separately and contains its existing fixtures.
- Live mode currently uses the built-in question bank; locally edited offline Create questions are not automatically imported. The LAN Glory screen is shared and simplified; records are aggregated by display name (case-insensitive), not authenticated accounts. Use consistent unique names. The latest game's winner crowns use saved winning-team records. `lan-history.json` is excluded from Git.
- Host/TV audio cues are played on the TV if present, otherwise the host. Exact narration duration, browser audio permissions and screen-awake support vary by device; verify them physically. Multiple TVs may play audio independently.
- The server is not intended for untrusted or public networks. No accounts or PIN/room code. A player joining while a match is in progress must wait in the lobby after the match, or reconnect with an existing session.
- The active match is not persisted across host server restarts. If a player disappears during a no-time-limit action, reconnect that player or use the host's End match control. The full Glory UI, reusable abstraction for future games, and polish are still follow-up tasks.

## Developer contract

POST /api/join (role, name, avatar); GET /api/state (Bearer token); POST /api/action (Bearer token and typed command). The server validates actor, role, match ID, phase, serial, round, finale index, deadline and suggestion-list revision as applicable. It derives player identity from the session rather than trusting phone-supplied indexes.
