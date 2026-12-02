// Staged scenes for the entry's screenshots: ?shot=start|action|surge|end
// builds a fixed, deterministic frame of the game (seeded) so each screenshot
// shows a real render of the game's own code at its best. Playing the game
// normally never reads these — they only run when the URL asks for a shot.

import { VIEW } from './config.js';
import { range } from './random.js';
import { createWorld, beginWave } from './world.js';
import {
  spawnRock, spawnMine, spawnHunter, spawnShards, spawnPowerup, spawnParticles,
} from './entities.js';

function scatterRocks(world, count) {
  for (let i = 0; i < count; i++) {
    const size = i % 3 === 0 ? 'big' : i % 3 === 1 ? 'medium' : 'small';
    const rock = spawnRock(world.rng, size, range(world.rng, 60, VIEW.width - 60), range(world.rng, 120, VIEW.height - 120), world.wave);
    world.rocks.push(rock);
  }
}

function scatterShards(world, count) {
  for (let i = 0; i < count; i++) {
    world.shards.push(...spawnShards(world.rng, range(world.rng, 120, VIEW.width - 120), range(world.rng, 160, VIEW.height - 160), 1));
  }
}

function stagePlaying(world, { score, wave, lives, combo, kills, shardsCaught }) {
  world.state = 'playing';
  world.score = score;
  world.wave = wave;
  world.lives = lives;
  world.combo = combo;
  world.comboTimer = combo > 1 ? 2.0 : 0;
  world.kills = kills;
  world.shardsCaught = shardsCaught;
  world.waveState = 'fighting';
  world.bannerTimer = 0;
  world.player.x = VIEW.width / 2 - 40;
  world.player.y = VIEW.height * 0.6;
  world.player.angle = -Math.PI / 2.4;
  // A few bullets already in flight so the shot reads as action.
  for (let i = 0; i < 4; i++) {
    const angle = -Math.PI / 2 + (i - 1.5) * 0.22;
    world.bullets.push({
      x: world.player.x + Math.cos(angle) * (60 + i * 55),
      y: world.player.y + Math.sin(angle) * (60 + i * 55),
      vx: Math.cos(angle) * 640,
      vy: Math.sin(angle) * 640,
      radius: 4,
      life: 1.1,
    });
  }
  world.particles.push(...spawnParticles(world.player.x + 90, world.player.y - 150, '#b9c6ff', 12, 220, 0.7));
  world.particles.push(...spawnParticles(world.player.x - 160, world.player.y - 90, '#ffb347', 8, 160, 0.5));
}

export function stageShot(world, name) {
  world.time = 12.5;
  if (name === 'start') {
    world.state = 'title';
    scatterRocks(world, 5);
    scatterShards(world, 6);
    world.player.x = VIEW.width / 2;
    world.player.y = VIEW.height * 0.68;
    return true;
  }
  if (name === 'action') {
    stagePlaying(world, { score: 1250, wave: 2, lives: 3, combo: 6, kills: 18, shardsCaught: 41 });
    world.best = 9800;
    scatterRocks(world, 7);
    scatterShards(world, 8);
    world.mines.push(spawnMine(world.rng, 2));
    world.mines[0].x = 700;
    world.mines[0].y = 220;
    return true;
  }
  if (name === 'surge') {
    stagePlaying(world, { score: 8430, wave: 5, lives: 2, combo: 12, kills: 64, shardsCaught: 158 });
    world.best = 9800;
    world.player.overdriveTimer = 5.5;
    world.player.shield = true;
    scatterRocks(world, 9);
    scatterShards(world, 10);
    const mine = spawnMine(world.rng, 5);
    mine.x = 730;
    mine.y = 200;
    world.mines.push(mine);
    const hunter = spawnHunter(world.rng, 5);
    hunter.x = 820;
    hunter.y = 300;
    hunter.angle = Math.PI;
    world.hunters.push(hunter);
    const hunter2 = spawnHunter(world.rng, 5);
    hunter2.x = 150;
    hunter2.y = 180;
    hunter2.angle = 0.4;
    world.hunters.push(hunter2);
    const powerup = spawnPowerup(world.rng, 620, 420);
    world.powerups.push(powerup);
    return true;
  }
  if (name === 'end') {
    world.state = 'gameover';
    world.score = 12750;
    world.wave = 6;
    world.lives = 0;
    world.kills = 87;
    world.shardsCaught = 214;
    world.best = 12750;
    world.newBest = true;
    world.deathCause = 'Smashed by an asteroid';
    scatterRocks(world, 4);
    world.particles.push(...spawnParticles(VIEW.width / 2 - 40, VIEW.height * 0.6, '#37f5d3', 24, 300, 1.2));
    return true;
  }
  return false;
}

export function shotFromUrl(url) {
  const params = new URLSearchParams(url.split('?')[1] ?? '');
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '7') || 7;
  return { shot, seed };
}
