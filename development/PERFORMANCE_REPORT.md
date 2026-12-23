# Performance report

Machine: cloud workspace, 2 CPU cores, no GPU, Chrome with SwiftShader (software 3D). A real PC is faster.

| Date | Version | Scene | Quality | FPS | Notes |
|---|---|---|---|---|---|
| 2026-12-22 | 0.29.0 | Coast, start | Minimum (Auto) | 43–44 | |
| 2026-12-23 | 0.29.0 | Coast, start | Minimum (Auto) | 37.7 | 311 draw calls, 151k triangles; same build, run-to-run variance |

Target: 30 FPS or more on a PC without a graphics card. Auto quality lowers resolution below 30 FPS.
