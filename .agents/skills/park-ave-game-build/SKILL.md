---
name: park-ave-game-build
description: Build, refine, audit or sign off a Park Ave Play Box game using the repository's mandatory Game Build Standard, including screen sizing, shared integration, scenario tests and release gates. Use for any new game or requested game audit in this repository.
---

# Park Ave Play Box game build workflow

1. Read `GAME-BUILD-STANDARD.md` in the repository root in full. It is the source of truth; do not duplicate or weaken its requirements here.
2. Identify the game named in the current chat or task. Read its existing design decisions, implementation and previous audit if present. Keep work scoped to that title unless a shared component is explicitly needed; protect approved behaviour of other games.
3. For new games, agree a concise design brief before implementation. For existing games, preserve approved mechanics; identify any genuine bugs or unresolved decisions instead of reopening the design.
4. Build/refine in the standard's stages. Check logo, slogan, palette, game category, settings, scoring/prizes, host, voice/subtitles, audio, screen roles, guide, lobby, crowns, stats, multiplayer and shared components. Create the TV-led How to Play guide after gameplay is agreed. Apply the standard's branded pre-game loading and presenter-name preparation contract, including a themed rotating message bank (no visible technical counts), bounded fallback, private cache reuse and authorised skip.
5. Apply the screen design contract: 16:9 no-scroll/no-clipping TV at required reference viewports; portrait phone layout with primary controls accessible. Test dense/worst-case phases and actual viewport scaling. Do not claim browser or physical-device verification without measurements or observations.
6. Apply the content size and replayability contract (section 2B): quantify actual demo fixtures and full content counts by pack/type, size against consumption and expected repeat-free matches, validate content, preserve non-repeat rotation, separate test records, and keep unseen content private. Mark not applicable only with a reason.
7. For ordinary feature changes, use the candidate-first validation gate in GAME-BUILD-STANDARD.md: exact candidate SHA must pass full LAN/browser and Windows jobs before fast-forward to multiplayer-lan. Use dev-tools/lan-preflight.cjs in a complete checkout where available. Run existing regression tests and targeted simulations for the requested game; add reproducible tests when practical. Record actual runs, assertions, failures and limitations. Check all required scenario and commentary paths. Treat local simulation, browser viewport testing and real multi-device networking as different evidence.
8. Produce or update a per-game audit using the standard. Mark each requirement verified, implemented but unverified, partial, missing, blocked, or not applicable with reason. Identify priority fixes and distinguish feature complete from release ready. Do not expose production answers, secrets or real family data in public files.
9. Report the result with repository links, changes made, remaining work and any decisions not explicitly approved. Never imply that a test or deployment was completed when it was not.

For an audit-only request, update the audit and standard as requested; don't silently modify gameplay. When the user names this skill in a separate game chat, use the same checklist and evidence rules.
