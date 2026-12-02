# Build sessions

This entry was built in a single Muse agent session on 2026-12-02 (WIB),
starting from the make.fun kit for `best-arcade-game-20261201-2000`:

- The top-level agent session (parent) that received harwansyah's go-ahead
  ("gas 22 nya") and delegated the build.
- The builder subagent session (agent `652feee3-5328-4c34-8d18-4f25c408e0b4`)
  that wrote every file in this repository: the game in `game/src/`, the
  hand-in program `main.ts`, the screenshots in `screenshots/`, and this file.

The full session logs are not stored here as loose files: they go up with
the entry as the transcript bundle the kit's CLI makes
(`node cli/makefun.mjs bundle --repo <this repository> --out
transcripts.tar.gz --muse-usage <usage rows>`), which is what the
submission carries. That bundle holds each session whole, the run record
(prompt, system prompt, instruction files, MCP servers, harness/model),
and the usage rows that price the build.

## Build outline (what the sessions did)

1. Downloaded the bounty kit, read the brief: a complete original arcade
   game, static files, offline, keyboard + mouse; screenshots must show
   score at top, lives in a corner, wave number, game over with final score.
2. Designed and wrote NOVA SALVAGE from scratch (no library): a neon
   asteroid-field salvage game — auto-firing cannon, splitting rocks,
   shard pickups with a combo multiplier, mines, hunter drones from wave 3,
   shield/magnet/overdrive power-ups, 3 lives, escalating waves, WebAudio
   synth sound effects, title / pause / game-over screens.
3. Play-tested headlessly: a built-in `?selftest=1` mode runs the real
   update loop for 15 simulated seconds and checks title → start → play →
   pause/resume → game over → restart. It passed (score 1334, 8 rocks
   destroyed, 22 shards caught in the test run). It also caught and fixed a
   real bug: the rock screen-wrap formula dragged every rock 60 px left per
   frame.
4. Took 4 real screenshots of the game's own code with headless Chromium
   (1280×720): title, wave-2 action, wave-5 surge, game over.
5. Ran `main.ts` locally: `dossier.json` builds cleanly. Ran the kit's
   `check`: all local checks pass; only `transcripts_present` waits on the
   bundle, which is made at submit time.
