# Next iteration

**Iteration 5 — Stage 1: split `main.js`, first module**

- Move the arena and rival code (`buildArena`, `arenaNext`, `RIVAL`, `rivalNext`, brackets) out of `js/main.js` into `js/arena.js`, passing what it needs through one `init` call. No behaviour change.
- Acceptance: `bot3.py` arena cup still won, `monkey.py` ERRORS 0, `main.js` shorter by the moved lines.
- Then the same for races, fishing and cooking, one per iteration.

Stage 1 pass check after the split: stable start (failsafe), saves (save_test, slots), input (pad, ui1), asset loading (failsafe), scene changes (monkey).

Questions waiting for the owner (do not build before an answer):
- Stonecrown Highlands and Mirrormere are not in the Story Bible. Keep them as side lands, or turn one into the Shrieking Peaks?
- Acts 2 (second half) to 4 need dialogue that is not written in the Bible. Write it and show the owner first?
