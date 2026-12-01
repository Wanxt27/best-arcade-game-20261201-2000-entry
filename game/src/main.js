// NEON COMET — Arcade Rush: bootstrap and the game loop.
// One job: wire input, sound, world and renderer together, own the
// mode transitions (title -> playing -> paused -> over), drain the
// world's event queue into sounds, and serve ?shot= / ?selftest=1.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { renderWorld } from './render.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { applyShot, runSelfTest, reportSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const sounds = createSoundBank();
const input = createInput(canvas);
const world = createWorld();

function playSoundFor(event) {
  if (event === 'pickup') sounds.pickup(world.combo);
  else if (event === 'rainbow') sounds.rainbow();
  else if (event === 'blast') sounds.zap();
  else if (event === 'hit') sounds.thud();
  else if (event === 'wave') sounds.fanfare();
  else if (event === 'gameOver') sounds.gameOver();
  else if (event === 'closeCall') sounds.closeCall();
  else if (event === 'shieldBreak') sounds.zap();
}

function drainEvents() {
  for (const event of world.events) playSoundFor(event);
  world.events.length = 0;
}

function handleModeKeys() {
  if (world.mode === 'title') {
    if (input.pressed('start') || input.clicked) {
      sounds.unlock();
      startGame(world);
      sounds.fanfare();
    }
  } else if (world.mode === 'playing') {
    if (input.pressed('pause')) world.mode = 'paused';
  } else if (world.mode === 'paused') {
    if (input.pressed('pause')) world.mode = 'playing';
  } else if (world.mode === 'over') {
    if (input.pressed('restart') || input.pressed('start')) {
      sounds.unlock();
      startGame(world);
    }
  }
  if (input.pressed('blast') || input.clicked) sounds.unlock();
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  handleModeKeys();
  updateWorld(world, input, dt);
  drainEvents();
  renderWorld(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

const shotName = params.get('shot');
if (params.get('selftest') === '1') {
  const results = runSelfTest();
  reportSelfTest(results);
  // Render the play state behind the report so the page is a real frame.
  applyShot(world, 'play');
  renderWorld(ctx, world);
  window.__shotReady = true;
} else if (shotName) {
  // Staged screenshot: one frozen, deterministic render of the game.
  applyShot(world, shotName);
  renderWorld(ctx, world);
  document.title = `NEON COMET — shot ${shotName}`;
  window.__shotReady = true;
} else {
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  requestAnimationFrame(frame);
}
