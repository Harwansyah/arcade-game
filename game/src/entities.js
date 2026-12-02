// Entity factories and per-frame updates. Entities are plain objects; each
// kind has a spawn function and an update function, and the world owns the
// lists. Nothing here draws — render.js does that.

import { PLAYER, ROCKS, SHARD, MINE, HUNTER, POWERUP, VIEW } from './config.js';
import { range, pick, angleTo, clamp, wrap } from './random.js';

export function makePlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height * 0.62,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    invulnerable: 0,
    shield: false,
    magnetTimer: 0,
    overdriveTimer: 0,
    thrust: 0,
  };
}

export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: range(rng, 0.6, 2.2),
      depth: range(rng, 0.15, 0.8),
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

function rockShape(rng) {
  const points = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    points.push(range(rng, 0.72, 1.12));
  }
  return points;
}

export function spawnRock(rng, size, x, y, wave) {
  const spec = ROCKS[size];
  const speedScale = 1 + (wave - 1) * 0.07;
  const speed = range(rng, spec.speed[0], spec.speed[1]) * speedScale;
  const angle = rng() * Math.PI * 2;
  return {
    kind: 'rock',
    size,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed * 0.6 + 26,
    radius: spec.radius,
    score: spec.score,
    spin: range(rng, -1.4, 1.4),
    rotation: rng() * Math.PI * 2,
    shape: rockShape(rng),
    hp: size === 'big' ? 3 : size === 'medium' ? 2 : 1,
  };
}

export function spawnRockAtEdge(rng, wave) {
  const size = pick(rng, ['big', 'big', 'medium', 'medium', 'small']);
  const fromTop = rng() < 0.72;
  const x = fromTop ? range(rng, 60, VIEW.width - 60) : rng() < 0.5 ? -50 : VIEW.width + 50;
  const y = fromTop ? -50 : range(rng, 60, VIEW.height * 0.6);
  return spawnRock(rng, size, x, y, wave);
}

export function spawnMine(rng, wave) {
  return {
    kind: 'mine',
    x: range(rng, 70, VIEW.width - 70),
    y: -30,
    vx: range(rng, -24, 24),
    vy: range(rng, 46, 70) * (1 + (wave - 1) * 0.05),
    radius: MINE.radius,
    score: MINE.score,
    pulse: rng() * Math.PI * 2,
    fuse: -1, // -1 means not triggered; counts down once shot
  };
}

export function spawnHunter(rng, wave) {
  const fromLeft = rng() < 0.5;
  return {
    kind: 'hunter',
    x: fromLeft ? -30 : VIEW.width + 30,
    y: range(rng, 60, VIEW.height * 0.45),
    vx: 0,
    vy: 0,
    angle: 0,
    radius: HUNTER.radius,
    score: HUNTER.score,
    hp: 3,
    wobble: rng() * Math.PI * 2,
  };
}

export function spawnShard(rng, x, y, vx, vy) {
  return {
    kind: 'shard',
    x,
    y,
    vx: vx + range(rng, -40, 40),
    vy: vy + range(rng, -40, 40),
    radius: SHARD.radius,
    life: SHARD.lifeSeconds,
    spin: range(rng, -3, 3),
    rotation: rng() * Math.PI * 2,
  };
}

export function spawnShards(rng, x, y, count) {
  const shards = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rng() * 0.5;
    const speed = range(rng, 60, 170);
    shards.push(spawnShard(rng, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed));
  }
  return shards;
}

export function spawnPowerup(rng, x, y) {
  const kind = pick(rng, ['shield', 'shield', 'magnet', 'magnet', 'overdrive']);
  return { kind: 'powerup', power: kind, x, y, vy: POWERUP.fallSpeed, radius: POWERUP.radius, bob: rng() * Math.PI * 2 };
}

export function spawnParticles(x, y, color, count, speed, life) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = Math.random() * speed;
    parts.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: life * (0.5 + Math.random() * 0.5),
      maxLife: life,
      size: 1.5 + Math.random() * 3,
      color,
    });
  }
  return parts;
}

export function spawnFloater(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

export function updatePlayer(player, input, dt) {
  const move = input.moveVector();
  if (move.x !== 0 || move.y !== 0) {
    input.usingMouse = false;
    player.vx += move.x * PLAYER.accel * dt;
    player.vy += move.y * PLAYER.accel * dt;
    player.thrust = 1;
  } else if (input.usingMouse && input.mouseInside) {
    const dx = input.mouseX - player.x;
    const dy = input.mouseY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const pull = clamp(dist / 90, 0.25, 1);
      player.vx += (dx / dist) * PLAYER.accel * 0.75 * pull * dt;
      player.vy += (dy / dist) * PLAYER.accel * 0.75 * pull * dt;
      player.thrust = clamp(dist / 120, 0.2, 1);
    } else {
      player.thrust = 0;
    }
  } else {
    player.thrust = 0;
  }
  const drag = Math.exp(-PLAYER.drag * dt);
  player.vx *= drag;
  player.vy *= drag;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x = clamp(player.x + player.vx * dt, 24, VIEW.width - 24);
  player.y = clamp(player.y + player.vy * dt, 90, VIEW.height - 24);
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.magnetTimer > 0) player.magnetTimer -= dt;
  if (player.overdriveTimer > 0) player.overdriveTimer -= dt;
}

export function aimAngle(player, input, targets) {
  if (input.usingMouse && input.mouseInside) {
    return angleTo(player.x, player.y, input.mouseX, input.mouseY);
  }
  let best = null;
  let bestDist = Infinity;
  for (const t of targets) {
    const d = Math.hypot(t.x - player.x, t.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  if (best) return angleTo(player.x, player.y, best.x, best.y);
  return player.angle;
}

export function updateBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
}

export function updateRock(rock, dt) {
  // Wrap horizontally across [-60, width+60]: shift into [0, width+120),
  // wrap there, shift back. (Wrapping the raw x would drag every rock 60px
  // left on every frame.)
  rock.x = wrap(rock.x + 60 + rock.vx * dt, VIEW.width + 120) - 60;
  rock.y += rock.vy * dt;
  rock.rotation += rock.spin * dt;
  if (rock.y > VIEW.height + 70) {
    rock.y = -60;
    rock.x = Math.random() * VIEW.width;
  }
}

export function updateShard(shard, player, dt) {
  const magnet = player.magnetTimer > 0 ? SHARD.pullRadius * 2.2 : SHARD.pullRadius;
  const dx = player.x - shard.x;
  const dy = player.y - shard.y;
  const dist = Math.hypot(dx, dy);
  if (dist < magnet && dist > 1) {
    const pull = (1 - dist / magnet) * SHARD.pullSpeed;
    shard.vx += (dx / dist) * pull * dt * 3;
    shard.vy += (dy / dist) * pull * dt * 3;
  }
  shard.vx *= Math.exp(-1.6 * dt);
  shard.vy *= Math.exp(-1.6 * dt);
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.rotation += shard.spin * dt;
  shard.life -= dt;
}

export function updateMine(mine, dt) {
  mine.x += mine.vx * dt;
  mine.y += mine.vy * dt;
  mine.pulse += dt * 6;
  if (mine.fuse >= 0) mine.fuse -= dt;
  if (mine.y > VIEW.height + 40) {
    mine.y = -30;
    mine.x = 70 + Math.random() * (VIEW.width - 140);
  }
}

export function updateHunter(hunter, player, dt) {
  hunter.wobble += dt * 3;
  const desired = angleTo(hunter.x, hunter.y, player.x, player.y);
  let diff = desired - hunter.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  hunter.angle += clamp(diff, -HUNTER.turnRate * dt, HUNTER.turnRate * dt);
  const speed = HUNTER.speed * (1 + Math.sin(hunter.wobble) * 0.15);
  hunter.vx = Math.cos(hunter.angle) * speed;
  hunter.vy = Math.sin(hunter.angle) * speed;
  hunter.x += hunter.vx * dt;
  hunter.y += hunter.vy * dt;
}

export function updatePowerup(powerup, dt) {
  powerup.y += powerup.vy * dt;
  powerup.bob += dt * 4;
}

export function updateParticle(part, dt) {
  part.x += part.vx * dt;
  part.y += part.vy * dt;
  part.vx *= Math.exp(-2 * dt);
  part.vy *= Math.exp(-2 * dt);
  part.life -= dt;
}

export function updateFloater(floater, dt) {
  floater.y -= 34 * dt;
  floater.life -= dt;
}
