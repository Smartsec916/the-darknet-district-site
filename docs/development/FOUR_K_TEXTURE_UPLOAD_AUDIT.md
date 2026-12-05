# 4096 × 4096 texture inventory

651 registered asset paths checked against the public tree, the licensed tree and the live asset manifest. 0 unavailable paths and 0 unresolved image references. One Companion Studio transfer contained 125 voice parts. The remaining 650 paths were models or images. All 331 external image references were resolved against their standalone entries. The census covers the built-in public and licensed game trees and the production asset manifest. Player-imported content is outside this catalog.

WebGL call durations are synchronous CPU time spent in the upload call, on an Acer Nitro ANV15-52 with Intel Graphics, Core 5 210H, Windows 11, Edge 158.0.4370.61 at 1280 × 720 Medium. A controlled replay loads the candidate with the normal game loader while a walking scene is rendering. It identifies upload cost without establishing when an ordinary player encounters the asset. Natural scene observations are listed separately.

| Asset | 4K images in source | Uploads in controlled replay | Slowest single upload | Sum of upload calls |
|---|---:|---:|---:|---:|
| Harness set | 15 | 15 | 266.2 ms | 2452.3 ms |
| Black leather cuffs | 1 | 1 | 172.2 ms | 172.2 ms |
| Cherry Byte | 6 | 6 | 441.8 ms | 1620.9 ms |
| Ike at Hardwired | 3 | 3 | 307.9 ms | 824.8 ms |
| Milked Studio 2 dancer | 3 | 3 | 159.8 ms | 473.1 ms |

## Observed during location visits

| Location | Phase | Asset and texture | Upload |
|---|---|---|---:|
| Low Quay | walking | npc-cherry-byte.vrpak / Image_0 | 191.0 ms |
| Low Quay | walking | npc-cherry-byte.vrpak / Image_7 | 132.9 ms |
| Low Quay | walking | npc-cherry-byte.vrpak / Image_8 | 180.9 ms |
| Low Quay | walking | npc-cherry-byte.vrpak / restored-hip-1 | 254.2 ms |
| Low Quay | walking | npc-cherry-byte.vrpak / restored-hip-2 | 380.9 ms |
| Low Quay | walking | npc-cherry-byte.vrpak / Cherry Byte lower-back albedo | 430.1 ms |
| Hardwired | walking | hardwired-ike.vrpak / texture_0_metallic-texture_0_roughness | 284.0 ms |
| Hardwired | walking | hardwired-ike.vrpak / texture_0_normal | 328.8 ms |
| Hardwired | walking | hardwired-ike.vrpak / texture_0 | 348.3 ms |
| Old Town | Arrival and play | No 4K uploads observed | — |
| Corporate | Arrival and play | No 4K uploads observed | — |
| Temple | Arrival and play | No 4K uploads observed | — |
| Milked | walking | studio-warrior.vrpak / FCAA_Normal | 187.0 ms |
| Milked | walking | studio-warrior.vrpak / FCAA_Roughness | 160.1 ms |
| Milked | walking | studio-warrior.vrpak / FCAA_Albedo | 185.9 ms |
| Vesper | Arrival and play | No 4K uploads observed | — |

The harness set and black leather cuffs belong to the apartment studio library. Their measured times came from a deliberate on-demand load. A sum across several uploads can span multiple frames. The location table records the production baseline before Cherry's arrival change in draft PR #749.
