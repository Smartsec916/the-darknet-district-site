# AGENTS.md

**Permanent campaign and skirmish parity.** Both modes must consume the same simulation and authoritative balancing configuration for equivalent equipment, movement, physics, AI, controls and feedback. Keep practice inventory, currency, records, discoveries and reputation separate. Only scenario parameters such as goals, population, restrictions and difficulty may vary. Add matched behavioral tests including an edited shared value. Never tune a second table for practice.

Consult the [faction continuity reference](docs/void-runner/design-source/10-faction-homeworlds.md) before changing story, characters, worlds, commerce or progression. It records the owner’s decisions on Mission 014, the Nexus and future surface access.

New browser-ready game assets of 1 MiB or larger go to Cloudflare R2. Run `npm run asset:publish -- <local-public-export> <logical-game-path>`, then commit the verified manifest entry and its consumer. Keep licensed originals in the private asset repository. See [the game asset publishing guide](docs/development/GAME_ASSET_PUBLISHING.md).

Instructions for coding agents live in `CLAUDE.md`. **For the current work, read the Start here section of `docs/development/AI_HANDOFF.md`, then `docs/development/AI_ROADMAP.md`**, then `CLAUDE.md` and the historical `VOID_RUNNER_HANDOFF.md`. November 2026 District-first decisions supersede the October Vesper/tutorial-first plan. Older handoffs (`CODEX_HANDOFF.md`, `CODEX_TO_CLAUDE_HANDOFF_2026-11-06.md`) are snapshots. Do not start work from them.

**Creative authority:** Follow the permanent owner-control instruction in CLAUDE.md. Document technical restrictions and expose configurable gameplay decisions through Dev Tools where practical.

**Release safety:** PR #212 merged on 11 Nov 2026. Do not revive it as the integration branch. Merge to `main` only when the owner says "deploy", "push", "pull it", or "go ahead and pull". The game is desktop and VR headsets only, not phones. Leave the Sleeping Pod room and the music player alone unless he asks. Validate character creator, Sleeping Pods, accounts/saves, and production API compatibility before a production change. Only unfinished **in-game** shop items may be cleared as needed; real website merchandise, customer entitlements and payment systems remain untouched. Licensed models stay in `Smartsec916/void-runner-licensed-assets` and are sealed at the Pages build. Never commit them to this repo.

Voice work: follow `docs/VOID_RUNNER_VOICE_PRODUCTION.md`. Approved voices in `tools/audio/npc-voice-registry.json` are locked; never change them, the model files, or the reserved special-character slot without the owner's approval.

**Art direction (permanent, Nov 2026):** the 3D game is PC-only and targets AAA dark cyberpunk. Before any graphics, environment, Blender or asset work, read the "PERMANENT DIRECTION" section of `docs/VOID_RUNNER_ART_DIRECTION.md`. It supersedes older graphics guidance.

**Resume point (15 Nov 2026):** read "CURRENT DEVELOPMENT STATE — RESUME HERE" at the top of `docs/development/AI_HANDOFF.md`. Next work: `docs/development/THREE_LOCATION_EXPANSION.md` (Corporate District, then Zen Zephyr Temple). Blender/Higgsfield is blocked: `docs/development/BLENDER_HIGGSFIELD.md`.
