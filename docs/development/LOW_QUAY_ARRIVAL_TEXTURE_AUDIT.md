# Low Quay arrival texture audit

Two cold entries into Low Quay reproduced a burst of six slow WebGL uploads from `crowd:npc-cherry-byte`, in `assets/models/crowd/npc-cherry-byte.vrpak`. Each image was 4096 × 4096. Both runs used the normal city entry and main-walk spawn in a fresh, signed-out Edge context. The camera stayed still and the scene continued streaming. Measured on Alpha 1.210, Acer Nitro ANV15-52, Intel Core 5 210H, Intel Graphics (driver 32.0.101.7077), Windows 11 Home 26300, Edge 158.0.4370.61, 1280 × 720, Medium.

| In upload order | Material use | First entry (ms) | Second entry (ms) |
|---|---|---:|---:|
| Image_0 | Base colour | 190.8 | 229.1 |
| Image_7 | Pink accessory normal | 134.2 | 130.9 |
| Image_8 | Pink accessory metallic/roughness | 192.3 | 179.9 |
| restored-hip-1 | Body metallic/roughness | 250.7 | 763.9 |
| restored-hip-2 | Body normal | 565.5 | 400.9 |
| Cherry Byte lower-back albedo | Body base colour | 460.5 | 448.9 |

The original unlabelled trace recorded six slow uploads and a final 416.3 ms call 11.12 seconds after entry. In the two labelled traces, the final call uploaded the lower-back albedo 4.88 and 7.71 seconds after entry. **The albedo is the best match for the original call.** Its historical texture ID cannot be recovered. The longest individual call varied between the body normal and metallic/roughness textures. Fixing only the albedo would leave other large hitches.

The timer enclosed the actual WebGL `texImage2D` call on the main thread. Babylon passed an HTML image through `_prepareWebGLTexture`. The diagnostic matched each uploaded image to an embedded image by length and a sampled-byte fingerprint, recorded all candidate matches, and checked its image index against Babylon’s internal texture URL. The six slow calls each had one matching model/image pair. The material assignments were also checked against the source model’s WebP extension and matching image fingerprints. No model or image data is included in this change.

## Proposed first experiment

Prepare a full-resolution GPU-compressed variant of Cherry’s material set, with offline mipmaps. Test a high-quality KTX2/UASTC encoding and an appropriate linear normal-map encoding. Keep the originals available for comparison. Verify that the Intel, NVIDIA and headset rendering paths actually upload compressed blocks, and measure the transcoding cost as well as cold-entry frame intervals. Inspect the back tattoo lettering, skin and normal highlights, straps and pink accessory from close range before considering a rollout. Block compression can introduce visible artifacts.

If those images cannot match the approved art, prepare and upload the original full-resolution material set under the existing Low Quay loading screen when Cherry will be requested near the entry point. Wait for GPU-ready textures before revealing the city. This would preserve the source pixels and move the wait to loading. Fetching the model in advance by itself would still leave the expensive upload on the first gameplay frames. Neither proposal has been implemented.

## Repeat

From the game repository with its existing dependencies and Microsoft Edge installed, run `node tests/quay-arrival-texture-browser.cjs`. Set `SITE_TEST_URL` to test a specific hosted game revision and `AUDIT_OUTPUT` to choose the output folder. The script uses an isolated profile and intercepts the loader only in its own flagged tab. It records upload timestamps, dimensions, model IDs, embedded image IDs, query and shader timings and frame intervals under `work/quay-arrival-traces/`. Compare the long calls in the first 30 seconds after `entered`. A fast or differently ordered run is a valid result. The runner stops if the known asset-import hook changes.

