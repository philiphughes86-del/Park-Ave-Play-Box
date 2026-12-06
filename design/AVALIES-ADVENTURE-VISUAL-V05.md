# Avalie's Adventure v0.5 — camera and presentation pacing

Classic Original browser-only. Preserves spiral and existing rules. One preview tile beyond the bend is bright and marked NEXT, with an unobtrusive route cue and gold minimap outline. Tiles and spacing scale 1.30–1.55 according to lane length; active player stays centred, distant end tiles can leave the camera view, and minimap remains the full-board reference. The active Bloobie is lifted slightly to expose the number.

Timing targets: roll caption 650 ms; individual hops 340 ms, turns 460 ms; landing 480 ms; snake/ladder announcement 1.5 s, travel 1.5 s, arrival hold 850 ms; next-player camera handover 1.1 s plus settle. Action buttons gated until presentation ends. Rainbow/treat/finish captions extended. Long moves use continuous camera interpolation with subtle zoom-out and blended lane visibility. These are initial subtitle-only timing values, to be synchronised with Avalie's locally prepared presenter clips under Voice Engine 2.0. Reduced-motion mode skips movement interpolation and shortens pauses. No recordings or voice assets generated/published.

Syntax and geometry checks cover all 49 states including start, corner preview selection and near-corner screen centres. Browser/device visual QA, complete build-standard sign-off and LAN integration remain outstanding. No game engine or LAN changes.
