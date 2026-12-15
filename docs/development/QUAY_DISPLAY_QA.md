# Low Quay display and service checks

## Billboard candidate 7af84cd8d

Compare the east-facing camera at (−11.35, 347) looking toward the west-facing wall at (−0.35, 347). Use Medium at 1280 × 720 and pitch −0.7029. A prepared local delivery save enters Low Quay. Network writes and production account activity were blocked. The game used the public build with the candidate script substituted on the comparison pass. The harness selected the same ads through the feed. Timing samples use the Babylon after-render callback. A 1% low is the reciprocal of the mean of the slowest one percent of intervals across each run.

| Pass | Frames | Mean FPS | 1% low FPS | p99 ms | Worst ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Alpha 1.723 | 1,440 | 52.6 | 9.5 | 68.2 | 206 |
| Candidate | 1,440 | 56.1 | 9.3 | 69.7 | 165 |
| Candidate with 48 s warm-up | 1,920 | 58.4 | 10.3 | 27.9 | 512 |
| Alpha 1.723 with 48 s warm-up | 1,920 | 57.0 | 10.0 | 25.9 | 504 |

Ordinary frames drew about 228 calls. GPU clocks varied between 495 and 1,170 MHz and system load varied. Runs were sequential, with order reversed on the second pair. The timing difference is inconclusive. Similar severe stalls in both versions still warrant investigation. Sample network retries, streaming, main thread tasks and shader work alongside frame times on a controlled PC before attributing the spikes to a particular subsystem. Repeat on low-power hardware and a physical headset. A separate software-canvas stress test measured median draw cost of 1.947 ms before and 2.599 ms after in nine batches per version. This measured a forced CPU readback path. Full gameplay timings are above.

The metal casing formerly sat 8.6 metres above the picture after the station climb. Both now inherit the scene transform. In game, four changes of elevation gave a constant 0.35 m lower trim. The isolated Chrome regression covers three presets and both aspect ratios. It also rebrands each campaign and checks that the old product disappears. The change adds no media requests.

Local evidence in work/first includes billboard-base.json, billboard-final.json, ad-warm-before.json, ad-warm-after.json, campaign-cost*.log, ad-offset-proof.png, frame-fix.log and product-screens.png. Run node tests/product-screens-browser.cjs from the release checkout. Set CHROME to an executable if Playwright's bundled browser is unavailable.

## Kitchen previews

The nine-day print cycle changes one preview and its associated slogan per kitchen on the existing texture. The clock and player inventory are unaffected. Both combo boards remain in place. Preview prices are decorative. The only order buttons are the 12-credit Grilled Footlong and Fully Loaded Taco. In a temporary Chrome profile both panels changed between day 2 and day 3. The prior build kept the same print. Review work/first/print-before-next.png, menu-publish-next.png and menu-publish-taco-next.png. All 70 Low Quay and rotation tests passed. Verify the production edition separately before release.

## Counter geometry, 14 December

Blender 5.3.1 and meshopt round trip. Between the Buns has 8,936 triangles at 435,108 bytes. Taco Socket has 10,272 at 485,612 bytes. One vertex-coloured primitive per stand. Removing bevels under carton sleeves leaves the four-model total at 1,107,216 bytes versus 1,118,512 previously. Four market and print tests passed. Retain the 11,000 triangle and 1,150,000 byte limits.

Chrome with a prepared local Quays visit and local asset interception. Compare work/first/meal-comparison.png at x 14.35 and −28.35, z 440.57 and 440.68, pitch .39. A direct jump from the pad to the counter exposed the service shell before the model requests ran. The repeat with actual mesh readiness took another 39,851 ms after approach (meal-ready.log). This is a congested cold streaming case, not a normal walk or a measured download time. Retest queue contention and failed requests before release.

## Public result

PR #863, merge bff67549c, Alpha 1.726. The deployment succeeded. Browser tests on the combined local branch passed all twelve redraw layouts and twelve alignment samples. In a disposable profile the production HUD showed Alpha 1.726 and public JS hashes matched 7af84cd8d for both ad-screens and low-quay-club. With a temporary local delivery state, exercised six live campaign designs and measured the lower screen edge at +0.35 m relative to its frame on four alternating station and street samples (parent offsets 0 and −8.6 m). See product-live.log and ad-live-proof.png. Separate clean startup reached the creator and then pod-waking. Public reads returned 200 for catalog and balance, 401 for unsigned account. No production account writes. The residency, audio, encounter and kitchen changes are local.

## Contended streaming follow-up

The previous queue moved each retry to the front. Newly requested crowd assets repeatedly displaced the kitchens. The local scheduler now preserves arrival order within a priority level. Mission speakers can promote a pending request. Grills and cooks precede general on-demand traffic, which precedes background preloads. No change to parallelism, cancellation, installation or encryption. Two Node fixtures saturate four slots, retry a passenger and existing requests 40 times, promote a speaker, handle failures and release a scene mid-load.

At the same direct jump, measure from the end of the initial approach capture until both meshes are enabled. The old wait was 39,851 ms. With queue priority, two samples were 249 and 5,793 ms. Promoting both cooks as well gave 492 ms for the grills and 9,657 ms for both actors to be mounted. These are individual cold scene probes with intercepted local GLBs, not a measured speedup on production or a network SLA. The earlier unsealed local loader sample is discarded because it could not load licensed characters. Later runs inject only the changed scheduling function into the published loader and retain the actual character path.

See work/first/cold-counter.png (old fallback, intentional two-model failure, mounted kitchens), meal-blocked.log and meal-service.log. Blocked requests left two interaction definitions and four enabled fallback pieces. The fallback still lacks food while the models are absent. Retest the natural arrival from rail and road, order handoffs, headsets and slower machines, plus cancellation and latency on other mission-heavy scenes before wider release. All seven checks passed for the published #863 merge.
