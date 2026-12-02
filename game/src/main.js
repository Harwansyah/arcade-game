// NOVA SALVAGE — boot, main loop and the headless self-test.
// The canvas is a fixed 960x720 stage scaled to fit the window; the game runs
// entirely from these static files with no network request.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorld, startGame } from './world.js';
import { renderWorld } from './render.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '20261202') || 20261202;
const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed, audio);

// A staged screenshot scene (?shot=...) renders one fixed frame of the game.
const { shot } = shotFromUrl(window.location.href);
if (shot) stageShot(world, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (!shot) updateWorld(world, input, dt);
  else world.time += dt; // staged scenes stay posed, only twinkle/shimmer moves
  renderWorld(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless self-test (?selftest=1): play the real update loop with scripted
// input for 15 simulated seconds and report PASS/FAIL into #selftest, so a
// browser run can prove the game works end to end with no console errors.
if (params.get('selftest') === '1') {
  try {
    const report = runSelfTest();
    document.getElementById('selftest').textContent = report;
  } catch (err) {
    document.getElementById('selftest').textContent = `SELFTEST FAIL: ${err.message}`;
  }
}

function runSelfTest() {
  const lines = [];
  const testAudio = createAudio();
  // Mute the test run: headless Chrome has no speakers and AudioContext may
  // warn; the game must not depend on sound to run.
  testAudio.toggleMute();
  const testWorld = createWorld(99, testAudio);
  const testInput = createInput(canvas);
  const step = () => updateWorld(testWorld, testInput, 1 / 60);

  if (testWorld.state !== 'title') throw new Error('expected title screen first');
  lines.push('title: ok');
  testInput.pressed.add('enter');
  step();
  if (testWorld.state !== 'playing') throw new Error('enter did not start the game');
  if (testWorld.wave !== 1) throw new Error('wave 1 did not begin');
  lines.push('start: ok, wave 1');

  // Fly toward the nearest shard when one is near, otherwise hold position
  // and let the cannon work; 15 simulated seconds of play.
  let sawShard = false;
  let sawRockBreak = false;
  for (let i = 0; i < 900; i++) {
    if (testWorld.shards.length > 0) {
      sawShard = true;
      const s = testWorld.shards[0];
      testInput.mouseX = s.x;
      testInput.mouseY = s.y;
      testInput.mouseInside = true;
      testInput.usingMouse = true;
    }
    const killsBefore = testWorld.kills;
    step();
    if (testWorld.kills > killsBefore) sawRockBreak = true;
    testInput.endFrame();
    if (testWorld.state === 'gameover') break;
  }
  lines.push(`after 15s sim: state=${testWorld.state} score=${testWorld.score} wave=${testWorld.wave} kills=${testWorld.kills} shards=${testWorld.shardsCaught} lives=${testWorld.lives}`);
  if (!sawRockBreak) throw new Error('no rock was destroyed in 15s of play');
  if (testWorld.score <= 0) throw new Error('score never moved');
  lines.push(`rocks destroyed: ${sawRockBreak ? 'yes' : 'no'}, shards seen: ${sawShard ? 'yes' : 'no'}`);

  // Pause and resume (only while still flying; the sim may already have
  // ended in game over, in which case restart first and test pause after).
  if (testWorld.state === 'gameover') {
    lines.push(`sim ended in game over (score=${testWorld.score}) — restarting to test pause`);
    for (let i = 0; i < 60; i++) {
      step();
      testInput.endFrame();
    }
    testInput.pressed.add('r');
    step();
    testInput.endFrame();
    if (testWorld.state !== 'playing') throw new Error('R did not restart after sim game over');
  }
  if (testWorld.state === 'playing') {
    testInput.pressed.add('p');
    step();
    if (testWorld.state !== 'paused') throw new Error('P did not pause');
    testInput.pressed.add('p');
    step();
    if (testWorld.state !== 'playing') throw new Error('P did not resume');
    lines.push('pause/resume: ok');
  }

  // Restart from game over.
  if (testWorld.state !== 'playing') {
    // The ship may have died during the guard wait; restart once more.
    testInput.pressed.add('r');
    step();
    testInput.endFrame();
    for (let i = 0; i < 60; i++) {
      step();
      testInput.endFrame();
    }
  }
  if (testWorld.state !== 'playing') throw new Error('could not reach playing state for fatal-hit test');
  testWorld.lives = 1;
  testWorld.player.invulnerable = 0;
  testWorld.player.shield = false;
  // Force a fatal hit through the world's own path: drop a rock on the ship.
  testWorld.rocks.push({
    kind: 'rock', size: 'small', x: testWorld.player.x, y: testWorld.player.y,
    vx: 0, vy: 0, radius: 15, score: 25, spin: 0, rotation: 0,
    shape: [1, 1, 1, 1, 1, 1, 1, 1, 1], hp: 1,
  });
  step();
  if (testWorld.state !== 'gameover') {
    throw new Error(`fatal hit did not end the game (state=${testWorld.state} lives=${testWorld.lives} invuln=${testWorld.player.invulnerable.toFixed(2)} shield=${testWorld.player.shield} rocks=${testWorld.rocks.length} player=${testWorld.player.x.toFixed(0)},${testWorld.player.y.toFixed(0)})`);
  }
  lines.push(`game over: ok, final score=${testWorld.score}`);
  // Wait out the restart guard beat, then restart with R.
  for (let i = 0; i < 60; i++) {
    step();
    testInput.endFrame();
  }
  testInput.pressed.add('r');
  step();
  if (testWorld.state !== 'playing' || testWorld.score !== 0 || testWorld.lives !== 3) {
    throw new Error('R did not restart cleanly');
  }
  lines.push('restart: ok');
  return `SELFTEST PASS\n${lines.join('\n')}`;
}
