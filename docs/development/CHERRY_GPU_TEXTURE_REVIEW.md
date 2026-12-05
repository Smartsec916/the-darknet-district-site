# Cherry Byte GPU texture review

The review copy compresses the six 4096 × 4096 maps with full-resolution UASTC and mipmaps. The six small fabric maps keep their original WebP bytes. Both renders use the same pose, lens, lights and game environment reflection in Babylon 8.26.0. The camera is at a fixed distance for each pair. The left image uses the current textures.

| Measure | Current | 4K-only trial |
|---|---:|---:|
| Model file, decimal MB | 13.8 | 52.8 |
| Six 4K base levels, MiB | 384 (RGBA8) | 96 (BC7) |
| Original texture resolution | 4096 × 4096 | 4096 × 4096 |

The RTX 4050 issued six 16 MiB compressed base-level uploads. All 403 non-image buffer views, material definitions, animation data and 12 texture bindings retain their original content or source index. The earlier all-texture trial turned part of the outer thigh black. Retaining the small fabric textures removed that patch. In all four close-ups, 95% of subject pixels differ by at most four levels in their most changed RGB channel on a 0–255 scale. The metal highlights and tattoo lettering remain visible.

This encoding increases the model download by 282%. The review contains screenshots only.

## Lower-back tattoo and silver shorts

![Lower-back tattoo and silver shorts, current and trial side by side](universe-graphics/cherry-texture-review/waist-tattoo.png)

## Velvet Rush shoulder and collar

![Velvet Rush shoulder and collar, current and trial side by side](universe-graphics/cherry-texture-review/shoulder-left.png)

## After Hours shoulder and collar

![After Hours shoulder and collar, current and trial side by side](universe-graphics/cherry-texture-review/shoulder-right.png)

## Belt and material highlights

![Belt and material highlights, current and trial side by side](universe-graphics/cherry-texture-review/belt-highlights.png)
