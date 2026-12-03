# Fish Mandarin speech release

Fish uses the original Mandarin audio clock for all eleven packaged recordings. Her English V1 translation has a separate source and timing. The Fish-only rollout applies eight speech shapes when her original model matches the reviewed SHA-256 digest.

The real Babylon browser regression is tests/fish-lip-sync-browser.cjs. Run it with Node and Playwright. BROWSER_EXECUTABLE can point to a locally installed Chromium browser. The test loads Fish, plays the actual paired recordings and checks movement, cancellation and the resting pose.

The character creator, pod exit, local save and public API compatibility passed the candidate smoke check. Compared with the same main revision, the full local suite introduced zero new failing tests. The separate cast rollout and its per-NPC checklist are tracked in pull request 706.

To roll back the Fish feature, revert the Fish release pull request. The original model, recordings, voice assignments and player save schema are preserved.
