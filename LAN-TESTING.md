# Park Ave Play Box — LAN networking preview

This branch is based on v0.17.5. It adds a real shared lobby without changing the GitHub Pages simulation or replacing the existing Survey Says! engine.

## Run on a Windows PC (or Mac/Linux)

1. Install Node.js 22 LTS or newer if not already installed.
2. Download this branch as a ZIP and extract it, or use Git:
   `git clone -b multiplayer-lan https://github.com/philiphughes86-del/Park-Ave-Play-Box.git`
3. Open a terminal in the extracted folder and run `node server.js`. No npm install or dependencies are required.
4. Open http://localhost:8080 on the PC and select TV display.
5. Connect your phone to the same home Wi-Fi. Open the LAN URL printed in the terminal (e.g. http://192.168.1.25:8080; use YOUR printed address), choose Party host, then enter your name.
6. Optionally open a different browser or private window on the PC to add a real Player, or add simulated players from the host's phone.

If Windows Firewall asks, allow Node.js on private networks only. Don't port-forward or expose this preview to the public internet. A guest Wi-Fi network may isolate devices. Keep the terminal running; Ctrl+C stops the server.

## Acceptance checks

- TV can join before the host. It is never a contestant.
- Host picks a game; TV and other phone(s) update automatically.
- Phones vote and send reactions; all screens share the same roster and votes.
- Only the host changes games, guide pages, bot count and whether the host plays.
- Add bots to reach eight contestants (a non-playing host and TVs are separate).
- Reload a phone tab and verify the same identity returns, with no duplicate player.
- Disable Wi-Fi briefly and re-enable it: expect reconnection; after 15 seconds the server marks the device offline; identities expire after ten minutes of inactivity. Host can remove offline non-host players.
- Leave party and check the roster updates.

## Automated checks

Run `node --check server.js`, `node --check lan-client.js`, and `node --test lan.test.js`. GitHub Actions runs the same checks. These are server and HTTP integration tests, not a substitute for browser or physical Wi-Fi tests.

## Deliberate limitations

- This is a one-room trusted-LAN prototype, with an in-memory authoritative lobby and half-second HTTP polling. No external server or cloud account.
- Survey Says! match launch is disabled in LAN mode. The next milestone is authoritative game phases/timers/bots and role-filtered views, private answers, phone inputs, scores, results and returning to lobby. Do not share the existing game object wholesale: it contains unrevealed answers and private data.
- Glory and winner crowns are browser-local in the existing demo; live crowns are suppressed until authoritative match history is shared. The offline demo is unaffected.
- No persistence across server restarts yet; a restarted server invalidates previous sessions. No room codes or internet access. Eight contestants including the host if playing; a non-playing host and up to three TVs are separate.
- This branch's browser bridge is loaded only by the local server. GitHub Pages will still run the offline demo.

The transport contract is POST /api/join (role, name, avatar), GET /api/state (Bearer token), POST /api/action (Bearer token and typed command). The server validates permissions, uses stable IDs rather than phone-supplied player indexes, and distributes revisioned snapshots.
