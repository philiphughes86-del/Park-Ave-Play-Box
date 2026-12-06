# Park Ave Play Box — development source of truth

The multiplayer-lan branch is LIVE and authoritative. Main is the GitHub Pages mirror of the integrated LIVE source; browser-only adapters may be included, but LAN behaviour must not be changed to suit static hosting. Server networking, generated voices, private content, player profiles and persistent stats remain local. Never publish private content or voice assets to this public repository.

The pre-alignment browser build is preserved at archive/browser-pre-lan-2026-12-06, including Don't Be a Sheep and its tests. Restore and integrate that game separately after Survey Says and Cards of Stupidity are polished. New games can be developed in branches and integrated into LIVE after testing. LAN releases should be packaged from LIVE on request. The original browser cards adapter is retained here because the LAN server removes it from its served HTML. Browser simulation must be tested independently of LAN.
