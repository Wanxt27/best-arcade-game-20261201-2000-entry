// NEON COMET — Arcade Rush: staged screenshots and the self-test.
// One job: given a URL query, either freeze the game in one of four
// showcase states (?shot=title|play|danger|over) for a real render,
// or run the game's own rules headlessly (?selftest=1) and report
// pass/fail in the page. No gameplay rules live here.

import { VIEW_WIDTH, VIEW_HEIGHT, BLAST } from './config.js';
import { mulberry32, range } from './random.js';
import { createWorld, startGame, updateWorld, fireBlast, advanceWave } from './world.js';
import { renderWorld } from './render.js';
import { comboForChain, orbScore } from './config.js';

function scatterAsteroids(world, count, rng) {
  for (let i = 0; i < count; i++) {
    world.asteroids.push({
      x: range(rng, 120, VIEW_WIDTH - 120),
      y: range(rng, 120, VIEW_HEIGHT - 120),
      vx: range(rng, -120, 120),
      vy: range(rng, -80, 80),
      radius: range(rng, 16, 36),
      rotation: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 2,
      nearAwarded: false,
      vertices: [0.9, 0.75, 1.0, 0.8, 0.95, 0.7, 0.85, 0.9],
    });
  }
}

function scatterOrbs(world, count, rng) {
  for (let i = 0; i < count; i++) {
    world.orbs.push({
      x: range(rng, 120, VIEW_WIDTH - 120),
      y: range(rng, 130, VIEW_HEIGHT - 130),
      vx: 0,
      vy: 0,
      radius: 13,
      rainbow: i === 0,
      pulse: rng() * Math.PI * 2,
      hue: range(rng, 0, 360),
    });
  }
}

function placeShip(world, x, y) {
  world.player.x = x;
  world.player.y = y;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.trail = [];
  for (let i = 0; i < 18; i++) {
    world.player.trail.push({ x: x - (18 - i) * 4, y: y + (18 - i) * 2 });
  }
}

// Build one frozen showcase state. Returns the state name.
export function applyShot(world, name) {
  const rng = mulberry32(1337 + name.length * 97);
  if (name === 'title') {
    world.mode = 'title';
    world.score = 0;
    world.lives = 3;
    world.wave = 1;
    world.banner = '';
    world.bannerTimer = 0;
    placeShip(world, VIEW_WIDTH * 0.82, VIEW_HEIGHT * 0.60);
    scatterAsteroids(world, 5, rng);
    scatterOrbs(world, 3, rng);
  } else if (name === 'play') {
    startGame(world);
    world.mode = 'playing';
    world.wave = 3;
    world.score = 1250;
    world.chain = 7;
    world.combo = 3;
    world.energy = 70;
    world.banner = '';
    world.bannerTimer = 0;
    placeShip(world, VIEW_WIDTH * 0.42, VIEW_HEIGHT * 0.58);
    scatterAsteroids(world, 8, rng);
    scatterOrbs(world, 5, rng);
    world.popups.push({ x: 700, y: 300, text: '+30', color: '#ffd23f', life: 1.1, maxLife: 1.1 });
  } else if (name === 'danger') {
    startGame(world);
    world.mode = 'playing';
    world.wave = 5;
    world.score = 3420;
    world.lives = 1;
    world.chain = 2;
    world.combo = 1;
    world.energy = 20;
    world.banner = 'WAVE 5';
    world.bannerTimer = 2.0;
    placeShip(world, VIEW_WIDTH * 0.5, VIEW_HEIGHT * 0.6);
    // A dense stream sweeping in from the left edge.
    for (let i = 0; i < 12; i++) {
      world.asteroids.push({
        x: -40 + i * 70,
        y: 140 + (i % 4) * 130,
        vx: 190 + i * 6,
        vy: (i % 2 === 0 ? 1 : -1) * 40,
        radius: 20 + (i % 3) * 7,
        rotation: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 2,
        nearAwarded: false,
        vertices: [0.9, 0.75, 1.0, 0.8, 0.95, 0.7, 0.85, 0.9],
      });
    }
    scatterOrbs(world, 2, rng);
  } else if (name === 'over') {
    startGame(world);
    world.mode = 'over';
    world.score = 4860;
    world.finalScore = 4860;
    world.best = 5200;
    world.lives = 0;
    world.wave = 6;
    world.banner = '';
    world.bannerTimer = 0;
    placeShip(world, VIEW_WIDTH / 2, VIEW_HEIGHT * 0.6);
    scatterAsteroids(world, 4, rng);
  } else {
    world.mode = 'title';
  }
  world.time = 3.0;
  return name;
}

const IDLE_INPUT = {
  held: () => false,
  pressed: () => false,
  clicked: false,
  pointer: { inside: false, x: 0, y: 0 },
};

function check(name, fn, results) {
  try {
    const detail = fn();
    results.push({ name, pass: detail === true, detail: detail === true ? 'ok' : String(detail) });
  } catch (error) {
    results.push({ name, pass: false, detail: `threw ${error.message}` });
  }
}

// Run the game's rules headlessly and return the check list.
export function runSelfTest() {
  const results = [];

  check('rng is deterministic', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 20; i++) if (a() !== b()) return 'sequences differ';
    return true;
  }, results);

  check('combo steps 1/2/3/4', () => {
    if (comboForChain(0) !== 1) return 'chain 0 should be x1';
    if (comboForChain(3) !== 2) return 'chain 3 should be x2';
    if (comboForChain(7) !== 3) return 'chain 7 should be x3';
    if (comboForChain(12) !== 4) return 'chain 12 should be x4';
    if (orbScore(3) !== 30) return 'orb at x3 should be 30';
    return true;
  }, results);

  check('orb pickup scores and chains', () => {
    const world = createWorld(7);
    startGame(world);
    world.orbs = [{ x: world.player.x, y: world.player.y, vx: 0, vy: 0, radius: 13, rainbow: false, pulse: 0, hue: 0 }];
    updateWorld(world, IDLE_INPUT, 0.016);
    if (world.score !== 10) return `score ${world.score}, expected 10`;
    if (world.chain !== 1) return `chain ${world.chain}, expected 1`;
    return true;
  }, results);

  check('three pickups raise the combo', () => {
    const world = createWorld(7);
    startGame(world);
    for (let i = 0; i < 3; i++) {
      world.orbs = [{ x: world.player.x, y: world.player.y, vx: 0, vy: 0, radius: 13, rainbow: false, pulse: 0, hue: 0 }];
      updateWorld(world, IDLE_INPUT, 0.016);
    }
    if (world.combo !== 2) return `combo ${world.combo}, expected 2`;
    if (world.score !== 40) return `score ${world.score}, expected 40 (10+10+20)`;
    return true;
  }, results);

  check('asteroid hit costs a life', () => {
    const world = createWorld(7);
    startGame(world);
    world.asteroids = [{ x: world.player.x, y: world.player.y, vx: 0, vy: 0, radius: 20, rotation: 0, spin: 0, nearAwarded: true, vertices: [1] }];
    updateWorld(world, IDLE_INPUT, 0.016);
    if (world.lives !== 2) return `lives ${world.lives}, expected 2`;
    if (world.invulnerableTimer <= 0) return 'no invulnerability after hit';
    return true;
  }, results);

  check('pulse blast clears nearby rocks', () => {
    const world = createWorld(7);
    startGame(world);
    world.asteroids = [{ x: world.player.x + 60, y: world.player.y, vx: 0, vy: 0, radius: 20, rotation: 0, spin: 0, nearAwarded: false, vertices: [1] }];
    const fired = fireBlast(world);
    if (!fired) return 'blast refused at full energy';
    if (world.asteroids.length !== 0) return 'rock survived the blast';
    if (world.energy >= BLAST.maxEnergy) return 'energy did not drop';
    return true;
  }, results);

  check('wave advances on the timer', () => {
    const world = createWorld(7);
    startGame(world);
    world.waveTimer = 24.99;
    updateWorld(world, IDLE_INPUT, 0.05);
    if (world.wave !== 2) return `wave ${world.wave}, expected 2`;
    if (world.banner !== 'WAVE 2') return `banner ${world.banner}`;
    return true;
  }, results);

  check('third hit ends the game', () => {
    const world = createWorld(7);
    startGame(world);
    world.lives = 1;
    world.score = 250;
    world.asteroids = [{ x: world.player.x, y: world.player.y, vx: 0, vy: 0, radius: 20, rotation: 0, spin: 0, nearAwarded: true, vertices: [1] }];
    updateWorld(world, IDLE_INPUT, 0.016);
    if (world.mode !== 'over') return `mode ${world.mode}, expected over`;
    if (world.finalScore !== 250) return `final ${world.finalScore}, expected 250`;
    return true;
  }, results);

  check('R restart resets the run', () => {
    const world = createWorld(7);
    startGame(world);
    world.mode = 'over';
    world.score = 999;
    world.lives = 0;
    startGame(world);
    if (world.mode !== 'playing') return `mode ${world.mode}`;
    if (world.score !== 0 || world.lives !== 3 || world.wave !== 1) return 'run not reset';
    return true;
  }, results);

  check('shield absorbs one hit', () => {
    const world = createWorld(7);
    startGame(world);
    world.shieldTimer = 5;
    world.asteroids = [{ x: world.player.x, y: world.player.y, vx: 0, vy: 0, radius: 20, rotation: 0, spin: 0, nearAwarded: true, vertices: [1] }];
    updateWorld(world, IDLE_INPUT, 0.016);
    if (world.lives !== 3) return `lives ${world.lives}, expected 3`;
    if (world.shieldTimer !== 0) return 'shield not consumed';
    return true;
  }, results);

  check('near miss pays the bonus', () => {
    const world = createWorld(7);
    startGame(world);
    world.player.x = 600;
    world.player.y = 400;
    world.asteroids = [{ x: 640, y: 400, vx: 120, vy: 0, radius: 18, rotation: 0, spin: 0, nearAwarded: false, vertices: [1] }];
    const before = world.score;
    updateWorld(world, IDLE_INPUT, 0.016);
    if (world.score !== before + 5) return `score ${world.score}, expected ${before + 5}`;
    return true;
  }, results);

  check('all four shots render', () => {
    const canvas = document.createElement('canvas');
    canvas.width = VIEW_WIDTH;
    canvas.height = VIEW_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no 2d context';
    for (const name of ['title', 'play', 'danger', 'over']) {
      const world = createWorld(99);
      applyShot(world, name);
      renderWorld(ctx, world);
    }
    return true;
  }, results);

  check('advanceWave helper works', () => {
    const world = createWorld(7);
    startGame(world);
    advanceWave(world);
    if (world.wave !== 2) return `wave ${world.wave}`;
    return true;
  }, results);

  return results;
}

// Write the self-test report into the page for headless reading.
export function reportSelfTest(results) {
  const passed = results.filter((r) => r.pass).length;
  const lines = results.map((r) => `${r.pass ? 'PASS' : 'FAIL'} ${r.name} — ${r.detail}`);
  const summary = `SELFTEST ${passed}/${results.length} ${passed === results.length ? 'PASS' : 'FAIL'}`;
  let pre = document.getElementById('selftest');
  if (!pre) {
    pre = document.createElement('pre');
    pre.id = 'selftest';
    pre.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9;color:#0f0;background:#000;font:12px monospace;white-space:pre-wrap';
    document.body.appendChild(pre);
  }
  pre.textContent = [summary, ...lines].join('\n');
  document.title = summary;
  window.__selftest = { passed, total: results.length, results };
  return summary;
}
