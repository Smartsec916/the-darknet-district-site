# Low Quay hidden-object prototype

The prototype is off by default. Opening the game with `?quayOcclusion=1` enables it in that tab. On entering a new one-metre camera cell, a candidate must be hidden by the same solid face from all eight corners before its draw can be skipped. The camera can turn inside the cell. A moving object that leaves its certified bounds draws immediately. V1 zoom and unsupported cameras use normal visibility.

Six paired samples per mode, per view, using all six orderings. Each entry is the median of six run medians in milliseconds, followed by the lowest and highest run median. Lower is better.

| GPU | Quality | Low Quay view | Off | Per-frame | Cell cache | Draw calls off / per-frame / cached | Changed pixels |
|---|---|---|---:|---:|---:|---:|---:|
| Intel | high | food court | 52.3 (47.7–53.3) | 45.2 (42.5–46.6) | 45.4 (44.5–51.1) | 1094 / 603 / 838 | 0 |
| Intel | high | main walk | 30.9 (30.1–33.8) | 31.8 (29.4–34.5) | 30.6 (28.6–32.5) | 384 / 342 / 341 | 0 |
| Intel | high | upper walkway | 57.0 (55.1–59.1) | 56.5 (55.6–61.0) | 56.3 (52.6–64.4) | 1274 / 995 / 1238.5 | 0 |
| Intel | medium | food court | 46.8 (44.2–52.1) | 41.7 (39.5–43.8) | 42.8 (40.0–45.9) | 1086 / 594 / 835 | 0 |
| Intel | medium | main walk | 30.2 (29.6–31.3) | 30.5 (27.5–32.1) | 29.1 (27.8–30.4) | 380 / 334 / 336 | 0 |
| Intel | medium | upper walkway | 54.5 (52.8–56.3) | 56.3 (52.1–57.3) | 52.4 (49.6–55.8) | 1267.5 / 986 / 1229.5 | 0 |
| RTX 4050 | high | food court | 44.9 (40.4–53.1) | 37.9 (36.1–38.5) | 40.1 (34.2–43.9) | 1095 / 603 / 841 | 0 |
| RTX 4050 | high | main walk | 24.1 (22.7–25.6) | 22.8 (21.6–25.0) | 21.4 (20.0–22.9) | 385 / 341 / 340 | 0 |
| RTX 4050 | high | upper walkway | 43.3 (42.4–44.7) | 44.5 (42.3–50.9) | 46.2 (39.8–53.0) | 1268 / 987.5 / 1234 | 0 |
| RTX 4050 | medium | food court | 42.2 (39.1–42.8) | 35.6 (33.8–37.4) | 36.5 (35.2–42.5) | 1081 / 589 / 821 | 0 |
| RTX 4050 | medium | main walk | 25.1 (22.5–28.6) | 24.3 (22.5–31.4) | 24.5 (22.1–33.6) | 390 / 345 / 341 | 0 |
| RTX 4050 | medium | upper walkway | 44.2 (39.5–50.8) | 47.4 (41.0–51.3) | 42.6 (41.0–45.1) | 1265 / 986 / 1229 | 0 |

## Why the RTX upper walkway slowed down

On Medium the original check cut draw calls from 1,265 to 986 and GPU time from 23.6 to 19.2 ms, while Babylon’s CPU time selecting active meshes rose from 11.9 to 18.0 ms. On High that selection rose from 11.5 to 18.0 ms. The CPU projected each candidate against building faces again every frame. This cost can outweigh the GPU work saved.

| RTX upper walkway | Per-frame check | Cell cache | Empty timing control |
|---|---:|---:|---:|
| medium | 5.75 ms | 0.19 ms | 0.14 ms |
| high | 5.91 ms | 0.22 ms | 0.12 ms |

The direct check timings are separate from the frame-time samples. Six counterbalanced trials of 36 scene renders per mode exclude the original frustum test and subtract the empty timing control. The cache also skips fewer objects on the upper walkway because each proof covers an entire cell. At RTX High it saved only 34 draw calls, and the cached median was 2.9 ms slower than off, with overlapping ranges. The food court benefited most. The evidence supports keeping the switch opt-in.

## Image checks

All 12 fixed-view PNG pairs were byte-identical. 132 further views covered a tinted booth window, a shop opening, a street corner and V1 zoom on the two adapters and both presets. 0 enabled-versus-disabled pairs differed. 2 disabled-versus-disabled controls differed between successive renders. On repeating affected camera sets at fixed timestamps, the enabled-versus-disabled pairs also matched. The extra controls can vary as a scene renders successive frames.

Windows 11 Home, Core 5 210H, Edge 158.0.4370.61, Intel Graphics and RTX 4050 Laptop using Direct3D 11. Alpha 1.233 with draft code supplied to the private test tab. Viewport 1280 × 720, native Medium target 1280 × 720 and High target 1506 × 847. The ROG Ally was untested.
