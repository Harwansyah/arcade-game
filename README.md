# NOVA SALVAGE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Harwansyah/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Harwansyah/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arcade game for the make.fun **"Make the best arcade game"** bounty
(`best-arcade-game-20261201-2000`). It plays offline in a desktop browser
from its own static files — no build step, no network request, no library.

## The game

You fly a salvage drone through an asteroid field. Blast the rocks, catch
the glowing shards they burst into, and don't get hit.

- **Move:** mouse (the ship glides to your pointer) or WASD / arrow keys.
  The cannon fires on its own and aims at your pointer — or at the nearest
  rock when you steer with keys.
- **Score:** shards are worth 10 points each, times a combo multiplier that
  grows with every shard you catch in a row (up to ×7). A hit — or letting
  the combo timer run out — resets it. Big rocks split into smaller ones;
  mines pay 75 points but explode and hurt you if you are close; hunter
  drones chase you from wave 3.
- **Power-ups:** shield (absorbs one hit), shard magnet, overdrive (rapid fire).
- **Waves:** each wave throws more and faster rocks at you, with a wave-clear
  bonus between waves. You have 3 lives.
- **Keys:** `P` pause, `M` mute, `R` restart after game over, `Enter` to start.

The HUD shows the score across the top, lives as ship icons in the top-left
corner, the wave number top-right, and the combo bar under the score. The
game-over screen shows the final score, the wave reached, rocks blasted and
shards caught, and the best score.

Sounds are synthesised live with WebAudio — no audio files. All art is drawn
in code on canvas.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`).

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning and palette), `random.js` (seeded RNG),
  `input.js` (keyboard and mouse), `audio.js` (synth sound effects),
  `entities.js` (spawning and updates), `world.js` (state, waves, scoring),
  `render.js` (all drawing and the HUD), `shots.js` (staged screenshot
  scenes), `main.js` (boot, loop and the headless self-test).
- `screenshots/` — 4 real renders of the game's own code (see `shots.json`).
- `main.ts`, `serve.ts` — the hand-in program and the local server.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `transcripts/` — the AI coding-agent session logs that built this entry.

## License

MIT — see `LICENSE`.
