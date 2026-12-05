# Publishing game assets

New and replacement browser-ready models, textures, audio, video, fonts and WASM files of **1 MiB (1,048,576 bytes) or larger** belong on R2. This applies to Void Runner and the five standalone arcade games. Smaller files may use the same workflow. Existing tracked assets can be migrated separately.

## Public game media

Keep the export outside the tracked game tree. From the site checkout run, for example:

```sh
npm run asset:publish -- "/path/to/rail-cab.glb" void-runner/assets/models/low-quay/rail-cab.glb
```

The tool uses your GitHub sign-in (GitHub CLI, Git Credential Manager, or a repository-scoped Actions token). The main-branch workflow uses the repository’s existing R2 secrets to authorize one short-lived upload. Your computer sends the file directly to the R2 bucket. GitHub receives the filename, hashes and size. A matching object is reused. The command downloads the public object, checks CORS, byte count and SHA-256, and only then writes the entry to `void-runner/asset-manifest.json`. If verification or a concurrent manifest edit interrupts the command, rerun it. To register an already uploaded content-addressed object, add `--register-existing` before the source filename.

Use the stable logical path in the game. Void Runner’s shared GLB loader resolves it automatically. For a direct image, audio or fetch consumer, call `await assetUrl(logicalPath, baseURL)` from `void-runner/asset-url.js` before assigning the URL. Use the same base that the original path resolves against. For static markup or CSS, use the verified HTTPS URL printed by the tool. Export self-contained models, or publish and wire each external dependency. Check the affected scene or game with the original binary absent, then commit the manifest and consumer changes together.

## Licensed assets

Keep the original model or texture and private pipeline inputs in the licensed repository. Deliver private `.vrpak` and `.vrtex` exports through the existing Pages build. For new paths at or above the cutoff, the build seals the pack, hashes the sealed bytes, and adds the mapping to the release manifest. The main release uploads and verifies the sealed object before Pages deploys. The public upload command is for redistributable media. Previously shipped licensed pack paths retain their existing delivery until reviewed individually.

## Release checks

The Pages build rejects new or changed large game binaries in the public Git tree and verifies new or changed public manifest entries. Production builds also verify each generated sealed R2 entry. Publishing an asset creates an immutable object. Deploying the game’s manifest and consumer puts it into use. Rolling back the manifest and consumer restores the previous URL.

After every successful production Pages deployment, the R2 mirror reads that deployment’s artifact and copies its browser assets to R2. This includes small media and the sealed copies of licensed models. It verifies the public bytes and writes the list at `releases/<Pages run ID>-<attempt>/browser-assets.json`. The manual workflow can replay a successful main release by run ID. The game continues to use its release manifest for direct R2 delivery.
