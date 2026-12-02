// The game world: state machine, waves, collisions, scoring and combo.
// States: title → playing ⇄ paused → gameover. The world owns every list and
// every number the HUD shows; render.js only reads them.

import { VIEW, PLAYER, ROCKS, SCORING, WAVES, MINE, HUNTER, SHARD } from './config.js';
import { makeRng, range, clamp } from './random.js';
import {
  makePlayer, makeStars, spawnRock, spawnRockAtEdge, spawnMine, spawnHunter,
  spawnShards, spawnPowerup, spawnParticles, spawnFloater,
  updatePlayer, updateBullet, updateRock, updateShard, updateMine, updateHunter,
  updatePowerup, updateParticle, updateFloater, aimAngle,
} from './entities.js';

export const BEST_KEY = 'nova-salvage-best';

export function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // storage unavailable (private mode): best score just lives this session
  }
}

export function createWorld(seed, audio) {
  const rng = makeRng(seed);
  return {
    rng,
    audio,
    state: 'title', // title | playing | paused | gameover
    time: 0,
    seed,
    player: makePlayer(),
    stars: makeStars(rng, 110),
    bullets: [],
    rocks: [],
    shards: [],
    mines: [],
    hunters: [],
    powerups: [],
    particles: [],
    floaters: [],
    score: 0,
    best: loadBest(),
    lives: PLAYER.lives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    waveState: 'idle', // idle | spawning | fighting | breather
    waveTimer: 0,
    toSpawn: 0,
    spawnTimer: 0,
    shake: 0,
    flash: 0,
    banner: '',
    bannerTimer: 0,
    newBest: false,
    deathCause: '',
    kills: 0,
    shardsCaught: 0,
  };
}

export function multiplier(world) {
  return 1 + Math.min(world.combo, 24) * 0.25;
}

export function startGame(world) {
  const best = world.best;
  const fresh = createWorld((Math.random() * 0xffffffff) >>> 0, world.audio);
  fresh.best = best;
  fresh.state = 'playing';
  Object.assign(world, fresh);
  world.best = best;
  beginWave(world, 1);
  world.audio.unlock();
}

export function beginWave(world, number) {
  world.wave = number;
  world.waveState = 'spawning';
  world.toSpawn = WAVES.rocksBase + WAVES.rocksPerWave * number;
  world.spawnTimer = 0.4;
  world.banner = `WAVE ${number}`;
  world.bannerTimer = 2.0;
  const mines = number >= WAVES.minesFromWave ? Math.min(1 + Math.floor(number / 2), 4) : 0;
  for (let i = 0; i < mines; i++) world.mines.push(spawnMine(world.rng, number));
  const hunters = number >= WAVES.huntersFromWave ? Math.min(number - 2, 3) : 0;
  for (let i = 0; i < hunters; i++) world.hunters.push(spawnHunter(world.rng, number));
}

function addScore(world, base, x, y) {
  const gained = Math.round(base * multiplier(world));
  world.score += gained;
  world.floaters.push(spawnFloater(x, y, `+${gained}`, '#ffe45e'));
  return gained;
}

function breakRock(world, rock) {
  const spec = ROCKS[rock.size];
  addScore(world, rock.score, rock.x, rock.y);
  world.kills += 1;
  world.particles.push(...spawnParticles(rock.x, rock.y, '#b9c6ff', 14, 260, 0.6));
  world.particles.push(...spawnParticles(rock.x, rock.y, '#ffe45e', 6, 180, 0.4));
  world.shards.push(...spawnShards(world.rng, rock.x, rock.y, rock.size === 'big' ? 5 : rock.size === 'medium' ? 3 : 1));
  if (spec.split) {
    for (let i = 0; i < spec.splitCount; i++) {
      const child = spawnRock(world.rng, spec.split, rock.x + range(world.rng, -14, 14), rock.y + range(world.rng, -14, 14), world.wave);
      world.rocks.push(child);
    }
  }
  if (rock.size === 'big' && world.rng() < 0.16) {
    world.powerups.push(spawnPowerup(world.rng, rock.x, rock.y));
  }
  world.audio.rockBreak();
}

function explodeMine(world, mine) {
  addScore(world, mine.score, mine.x, mine.y);
  world.kills += 1;
  world.particles.push(...spawnParticles(mine.x, mine.y, '#ff4d6d', 26, 380, 0.7));
  world.particles.push(...spawnParticles(mine.x, mine.y, '#ffb347', 14, 260, 0.5));
  world.shake = Math.max(world.shake, 10);
  world.audio.rockBreak();
  // The blast hurts the player too if they are close: the risk in shooting mines.
  const player = world.player;
  const dist = Math.hypot(player.x - mine.x, player.y - mine.y);
  if (dist < MINE.blastRadius + player.radius && player.invulnerable <= 0) {
    hurtPlayer(world, 'Caught in a mine blast');
  }
}

export function hurtPlayer(world, cause) {
  const player = world.player;
  if (player.invulnerable > 0 || world.state !== 'playing') return;
  if (player.shield) {
    player.shield = false;
    player.invulnerable = 1.4;
    world.particles.push(...spawnParticles(player.x, player.y, '#5ec8ff', 22, 300, 0.6));
    world.floaters.push(spawnFloater(player.x, player.y - 30, 'SHIELD SAVED YOU', '#5ec8ff'));
    world.audio.hit();
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  player.invulnerable = PLAYER.invulnerableSeconds;
  world.shake = 16;
  world.flash = 0.5;
  world.deathCause = cause;
  world.particles.push(...spawnParticles(player.x, player.y, '#37f5d3', 30, 380, 0.8));
  world.particles.push(...spawnParticles(player.x, player.y, '#ff4d6d', 16, 300, 0.6));
  world.audio.hit();
  if (world.lives <= 0) {
    endGame(world);
  }
}

function endGame(world) {
  world.state = 'gameover';
  world.gameoverAt = world.time;
  world.newBest = world.score > world.best;
  if (world.newBest) {
    world.best = world.score;
    saveBest(world.score);
  }
  world.audio.gameOver();
}

function fireBullet(world) {
  const player = world.player;
  const targets = [...world.rocks, ...world.mines, ...world.hunters];
  const angle = aimAngle(player, world.input, targets);
  player.angle = angle;
  const nose = player.radius + 8;
  world.bullets.push({
    x: player.x + Math.cos(angle) * nose,
    y: player.y + Math.sin(angle) * nose,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: 4,
    life: 1.1,
  });
  world.audio.shoot();
}

function hitCircle(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

function updatePlaying(world, input, dt) {
  const player = world.player;
  world.input = input;
  updatePlayer(player, input, dt);

  // Cannon auto-fires; holding mouse/space doubles the burst rate for a moment.
  player.fireTimer -= dt;
  const interval = player.overdriveTimer > 0 ? PLAYER.overdriveInterval : PLAYER.fireInterval;
  if (player.fireTimer <= 0) {
    fireBullet(world);
    player.fireTimer = interval;
  }

  // Wave spawning and clearing.
  if (world.waveState === 'spawning') {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0 && world.toSpawn > 0) {
      world.rocks.push(spawnRockAtEdge(world.rng, world.wave));
      world.toSpawn -= 1;
      world.spawnTimer = 0.55;
    }
    if (world.toSpawn <= 0) world.waveState = 'fighting';
  } else if (world.waveState === 'fighting') {
    if (world.rocks.length === 0 && world.mines.length === 0 && world.hunters.length === 0) {
      const bonus = SCORING.waveClearBonus * world.wave;
      world.score += bonus;
      world.floaters.push(spawnFloater(VIEW.width / 2, VIEW.height / 2 - 60, `WAVE BONUS +${bonus}`, '#37f5d3'));
      world.waveState = 'breather';
      world.waveTimer = WAVES.breatherSeconds;
      world.banner = 'WAVE CLEAR';
      world.bannerTimer = 2.0;
      world.audio.waveClear();
    }
  } else if (world.waveState === 'breather') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) beginWave(world, world.wave + 1);
  }

  // Combo decay.
  if (world.combo > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;

  // Bullets.
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const bullet = world.bullets[i];
    updateBullet(bullet, dt);
    if (bullet.life <= 0 || bullet.x < -20 || bullet.x > VIEW.width + 20 || bullet.y < -20 || bullet.y > VIEW.height + 20) {
      world.bullets.splice(i, 1);
      continue;
    }
    let consumed = false;
    for (let j = world.rocks.length - 1; j >= 0; j--) {
      const rock = world.rocks[j];
      if (hitCircle(bullet, rock)) {
        rock.hp -= 1;
        world.particles.push(...spawnParticles(bullet.x, bullet.y, '#ffe45e', 4, 140, 0.3));
        if (rock.hp <= 0) {
          world.rocks.splice(j, 1);
          breakRock(world, rock);
        }
        consumed = true;
        break;
      }
    }
    if (consumed) {
      world.bullets.splice(i, 1);
      continue;
    }
    for (let j = world.mines.length - 1; j >= 0; j--) {
      const mine = world.mines[j];
      if (hitCircle(bullet, mine) && mine.fuse < 0) {
        mine.fuse = MINE.fuseSeconds;
        consumed = true;
        break;
      }
    }
    if (consumed) {
      world.bullets.splice(i, 1);
      continue;
    }
    for (let j = world.hunters.length - 1; j >= 0; j--) {
      const hunter = world.hunters[j];
      if (hitCircle(bullet, hunter)) {
        hunter.hp -= 1;
        world.particles.push(...spawnParticles(bullet.x, bullet.y, '#ff5df2', 5, 160, 0.3));
        if (hunter.hp <= 0) {
          world.hunters.splice(j, 1);
          addScore(world, hunter.score, hunter.x, hunter.y);
          world.kills += 1;
          world.particles.push(...spawnParticles(hunter.x, hunter.y, '#ff5df2', 22, 320, 0.7));
          world.audio.rockBreak();
        }
        consumed = true;
        break;
      }
    }
    if (consumed) world.bullets.splice(i, 1);
  }

  // Rocks, mines, hunters move.
  for (const rock of world.rocks) updateRock(rock, dt);
  for (let i = world.mines.length - 1; i >= 0; i--) {
    const mine = world.mines[i];
    updateMine(mine, dt);
    if (mine.fuse >= 0 && mine.fuse <= 0) {
      world.mines.splice(i, 1);
      explodeMine(world, mine);
    }
  }
  for (const hunter of world.hunters) updateHunter(hunter, player, dt);
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const powerup = world.powerups[i];
    updatePowerup(powerup, dt);
    if (powerup.y > VIEW.height + 30) world.powerups.splice(i, 1);
  }

  // Shards drift, get pulled in, get caught.
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    updateShard(shard, player, dt);
    if (shard.life <= 0) {
      world.shards.splice(i, 1);
      continue;
    }
    if (hitCircle(shard, player)) {
      world.shards.splice(i, 1);
      world.shardsCaught += 1;
      world.combo += 1;
      world.comboTimer = SCORING.comboWindowSeconds;
      addScore(world, SHARD.value, shard.x, shard.y);
      world.particles.push(...spawnParticles(shard.x, shard.y, '#ffb347', 5, 120, 0.35));
      world.audio.pickup(world.combo);
    }
  }

  // Player collisions: rocks, mines, hunters, power-ups.
  if (player.invulnerable <= 0) {
    for (let j = world.rocks.length - 1; j >= 0; j--) {
      const rock = world.rocks[j];
      if (hitCircle(rock, player)) {
        world.rocks.splice(j, 1);
        breakRock(world, rock);
        hurtPlayer(world, 'Smashed by an asteroid');
        break;
      }
    }
  }
  if (player.invulnerable <= 0 && world.state === 'playing') {
    for (let j = world.mines.length - 1; j >= 0; j--) {
      const mine = world.mines[j];
      if (hitCircle(mine, player)) {
        world.mines.splice(j, 1);
        explodeMine(world, mine);
        break;
      }
    }
  }
  if (player.invulnerable <= 0 && world.state === 'playing') {
    for (const hunter of world.hunters) {
      if (hitCircle(hunter, player)) {
        hurtPlayer(world, 'Caught by a hunter drone');
        break;
      }
    }
  }
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const powerup = world.powerups[i];
    if (hitCircle(powerup, player)) {
      world.powerups.splice(i, 1);
      if (powerup.power === 'shield') {
        player.shield = true;
        world.floaters.push(spawnFloater(player.x, player.y - 30, 'SHIELD UP', '#5ec8ff'));
      } else if (powerup.power === 'magnet') {
        player.magnetTimer = PLAYER.magnetPowerSeconds;
        world.floaters.push(spawnFloater(player.x, player.y - 30, 'SHARD MAGNET', '#c77dff'));
      } else {
        player.overdriveTimer = PLAYER.overdriveSeconds;
        world.floaters.push(spawnFloater(player.x, player.y - 30, 'OVERDRIVE', '#ffe45e'));
      }
      world.audio.powerup();
    }
  }

  // Particles and floating score text.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    updateParticle(world.particles[i], dt);
    if (world.particles[i].life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    updateFloater(world.floaters[i], dt);
    if (world.floaters[i].life <= 0) world.floaters.splice(i, 1);
  }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
  for (const star of world.stars) star.twinkle += dt * 2;

  // Global keys, available on every screen.
  if (input.consumePressed('m')) {
    const muted = world.audio.toggleMute();
    world.floaters.push(spawnFloater(VIEW.width / 2, 120, muted ? 'SOUND OFF' : 'SOUND ON', '#8fa8c8'));
  }
  if (world.state === 'title') {
    if (input.consumePressed('enter') || input.consumePressed(' ') || input.mouseDown) {
      input.mouseDown = false;
      startGame(world);
    }
    return;
  }
  if (world.state === 'gameover') {
    // A short beat before restart counts, so the click that killed the ship
    // cannot instantly restart the run.
    if (world.time - (world.gameoverAt ?? 0) < 0.8) return;
    if (input.consumePressed('r') || input.consumePressed('enter') || input.mouseDown) {
      input.mouseDown = false;
      startGame(world);
    }
    return;
  }
  if (world.state === 'playing') {
    if (input.consumePressed('p') || input.consumePressed('escape')) {
      world.state = 'paused';
      return;
    }
    updatePlaying(world, input, dt);
    return;
  }
  if (world.state === 'paused') {
    if (input.consumePressed('p') || input.consumePressed('escape') || input.consumePressed('enter')) {
      world.state = 'playing';
    }
  }
}
