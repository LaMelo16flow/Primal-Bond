# Next iteration

**Iteration 4 — Stage 1: controller support**

- Read a gamepad with the browser Gamepad API: left stick moves, right stick turns the camera, face buttons for moves 1-4, shoulders for dodge and Tether Strike, Start for the menu. Works next to keyboard and touch; menus can be navigated with the D-pad.
- Acceptance: a simulated gamepad in the browser test moves the hero, turns the camera, uses a move and opens the menu; keyboard and touch still work; `monkey.py` ERRORS 0; controls listed in Settings > Controls in English and French.

After that (Stage 1 remaining): move the feature code (arena, races, fishing, cooking) out of `main.js` into its own file, one feature at a time, with tests after each move.

Questions waiting for the owner (do not build before an answer):
- Stonecrown Highlands and Mirrormere are not in the Story Bible. Keep them as side lands, or turn one into the Shrieking Peaks?
- Acts 2 (second half) to 4 need dialogue that is not written in the Bible. Write it and show the owner first?
