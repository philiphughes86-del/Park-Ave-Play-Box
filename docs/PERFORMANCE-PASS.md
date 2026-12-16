# Play Box browser performance pass

Base branch: multiplayer-lan at `4db5910`. Candidate branch: `multiplayer-lan-candidate/performance-pass`. Gameplay rules, phone protocol, save schemas, media choices and updater behaviour are outside this pass.

## Findings and changes

| Area | Finding | Action |
| --- | --- | --- |
| Shared display and controller | The state poll can treat an exception during rendering as a connectivity failure. If recovery throws, the next poll may never be scheduled. A failed redraw can also advance the revision before the DOM catches up. | Report the render failure separately, show a short TV recovery status and retry the same revision. Schedule the next poll in a finally block. Retain the existing party session. Reset Wizarding's render key on exceptions so a partially painted scene can be retried. |
| All phone games and shared timers | Repeated snapshots write the same local player profile and the short timer interval can rewrite identical text. | Persist a profile when its name or avatar changes. Assign countdown and Sheep loading text only when the displayed text changes. |
| Wizarding TV | The motion loop can write identical transforms and tile attributes. Static overview builds compute distance shading even when tilt is zero. The SVG also contains unreferenced Hall Wall, Side, Bevel and Grain definitions. | Skip identical mutations, reuse focus lookup data within a snapshot, skip the distance calculation for a flat view, and remove the four definitions. Keep the existing Flat tiles and Player boxes diagnostic switches. |
| Other game screens | Adventure's independent iframe and its effects, Sheep's staged reveals, Cards and Survey's presentation patches, and Fortune Wheel's SVG wheel have distinct rendering and timing requirements. A shared renderer rewrite would have broader risks. | Apply the shared fixes above. Profile each marquee scene before changing its presentation. |
| Server and assets | Poll snapshots contain time and per-view private state. Pooling these snapshots across devices would require a protocol and privacy review. Local art, synthesis caches, offline previews and retired Dice Bluff compatibility have other entry points. | Keep them. Profile server event-loop delay and response size separately if the TV and phones stall together. |

## Checks and physical follow-up

- The browser regression injects repeated Wizarding render failures and checks that the TV recovers on the same revision without rejoining. Existing independent TV, phone, game and release checks remain in the workflow.
- The changes reduce unnecessary work. They do not establish a physical FPS gain or identify the cause of a previously observed blackout. The recovery banner covers JavaScript state-render failures. It cannot appear during HDMI signal loss, a browser compositor stall, or a frozen JavaScript thread.
- On the actual TV, compare the same castle movement and wand scene on the base and candidate, at the same resolution and rendering options, with the same number of devices. Record the quality-overlay FPS and the longest frames in a browser performance trace. If it blacks out, note whether the TV reports signal loss, whether browser chrome also disappears, and whether the phones and audio keep working. Compare the Flat tiles and Player boxes switches separately if movement is still slow.
