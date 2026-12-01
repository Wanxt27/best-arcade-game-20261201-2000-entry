// NEON COMET — Arcade Rush: the game world.
// One job: own every entity (ship, asteroids, orbs, particles,
// popups) and every rule that moves them — waves, combo scoring,
// collisions, lives, shield, blast — and nothing about drawing.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PLAYER,
  BLAST,
  ORB,
  ASTEROID,
  WAVE,
  orbScore,
  comboForChain,
  spawnIntervalForWave,
  asteroidSpeedForWave,
} from './config.js';
import { mulberry32, range, intRange, pick } from './random.js';

const PATTERNS = ['stream', 'spiral', 'crossfire'];
const RAINBOW_EVERY = 9;

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW_WIDTH,
      y: rng() * VIEW_HEIGHT,
      depth: 0.15 + rng() * 0.85,
      size: 0.6 + rng() * 1.9,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

function makeNebula(rng) {
  const blobs = [];
  for (let i = 0; i < 5; i++) {
    blobs.push({
      x: rng() * VIEW_WIDTH,
      y: rng() * VIEW_HEIGHT,
      radius: 160 + rng() * 220,
      hue: pick(rng, [280, 190, 320, 230]),
      drift: (rng() - 0.5) * 6,
    });
  }
  return blobs;
}

function makeAsteroid(rng, wave, edge) {
  const speed = asteroidSpeedForWave(wave);
  const radius = Math.min(
    ASTEROID.maxRadiusCap,
    range(rng, ASTEROID.minRadius, ASTEROID.maxRadius) + (wave - 1) * ASTEROID.radiusPerWave,
  );
  const rock = { x: 0, y: 0, vx: 0, vy: 0, radius, rotation: rng() * Math.PI * 2, spin: (rng() - 0.5) * 2.4, nearAwarded: false, vertices: [] };
  const points = intRange(rng, 7, 10);
  for (let i = 0; i < points; i++) {
    rock.vertices.push(0.72 + rng() * 0.38);
  }
  const speedValue = range(rng, speed.min, speed.max);
  const margin = 50;
  if (edge === 'left') {
    rock.x = -margin;
    rock.y = range(rng, 80, VIEW_HEIGHT - 80);
    rock.vx = speedValue;
    rock.vy = range(rng, -60, 60);
  } else if (edge === 'right') {
    rock.x = VIEW_WIDTH + margin;
    rock.y = range(rng, 80, VIEW_HEIGHT - 80);
    rock.vx = -speedValue;
    rock.vy = range(rng, -60, 60);
  } else if (edge === 'top') {
    rock.x = range(rng, 80, VIEW_WIDTH - 80);
    rock.y = -margin;
    rock.vx = range(rng, -70, 70);
    rock.vy = speedValue;
  } else {
    rock.x = range(rng, 80, VIEW_WIDTH - 80);
    rock.y = VIEW_HEIGHT + margin;
    rock.vx = range(rng, -70, 70);
    rock.vy = -speedValue;
  }
  return rock;
}

function makeOrb(rng, rainbow) {
  return {
    x: pick(rng, [-30, VIEW_WIDTH + 30]),
    y: range(rng, 90, VIEW_HEIGHT - 120),
    vx: 0,
    vy: range(rng, -14, 14),
    radius: ORB.radius,
    rainbow,
    pulse: rng() * Math.PI * 2,
    hue: 0,
  };
}

export function createWorld(seed = 20261201) {
  const rng = mulberry32(seed);
  const world = {
    rng,
    mode: 'title',
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 1,
    chain: 0,
    chainTimer: 0,
    orbsCollected: 0,
    waveTimer: 0,
    waveOrbs: 0,
    banner: '',
    bannerTimer: 0,
    energy: BLAST.maxEnergy,
    shieldTimer: 0,
    flashTimer: 0,
    stunTimer: 0,
    invulnerableTimer: 0,
    time: 0,
    finalScore: 0,
    spawnTimer: 0.8,
    patternIndex: 0,
    patternTimer: 0,
    spiralAngle: 0,
    stars: makeStars(rng, 130),
    nebula: makeNebula(rng),
    player: {
      x: VIEW_WIDTH / 2,
      y: VIEW_HEIGHT * 0.62,
      vx: 0,
      vy: 0,
      radius: PLAYER.radius,
      angle: -Math.PI / 2,
      trail: [],
    },
    asteroids: [],
    orbs: [],
    particles: [],
    popups: [],
    events: [],
  };
  try {
    world.best = Number(window.localStorage.getItem('neon-comet-best') || 0) || 0;
  } catch {
    world.best = 0;
  }
  return world;
}

export function saveBest(world) {
  try {
    window.localStorage.setItem('neon-comet-best', String(world.best));
  } catch {
    // Best score is nice to have; a blocked store must not break play.
  }
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const power = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function spawnAsteroid(world, edge) {
  world.asteroids.push(makeAsteroid(world.rng, world.wave, edge));
}

function spawnOrb(world) {
  const orb = makeOrb(world.rng, world.orbsCollected % RAINBOW_EVERY === RAINBOW_EVERY - 1);
  orb.vx = orb.x < 0 ? range(world.rng, 42, 78) : -range(world.rng, 42, 78);
  world.orbs.push(orb);
}

function spawnPattern(world) {
  const pattern = PATTERNS[world.patternIndex % PATTERNS.length];
  if (pattern === 'stream') {
    const edge = pick(world.rng, ['left', 'right', 'top']);
    const count = 3 + Math.min(4, world.wave);
    for (let i = 0; i < count; i++) {
      const rock = makeAsteroid(world.rng, world.wave, edge);
      const gap = 46;
      if (edge === 'left' || edge === 'right') rock.y += (i - count / 2) * gap;
      else rock.x += (i - count / 2) * gap;
      world.asteroids.push(rock);
    }
  } else if (pattern === 'spiral') {
    const edges = ['left', 'top', 'right', 'bottom'];
    for (let i = 0; i < 4; i++) {
      world.spiralAngle += Math.PI / 2.2;
      spawnAsteroid(world, edges[i % edges.length]);
    }
  } else {
    spawnAsteroid(world, 'left');
    spawnAsteroid(world, 'right');
    if (world.wave >= 3) spawnAsteroid(world, 'top');
  }
  world.patternIndex += 1;
}

export function advanceWave(world) {
  world.wave += 1;
  world.waveTimer = 0;
  world.waveOrbs = 0;
  world.banner = `WAVE ${world.wave}`;
  world.bannerTimer = WAVE.bannerSeconds;
  world.events.push('wave');
}

function collectOrb(world, orb) {
  world.orbsCollected += 1;
  world.waveOrbs += 1;
  world.chain += 1;
  world.chainTimer = ORB.chainWindowSeconds;
  world.combo = comboForChain(world.chain);
  if (orb.rainbow) {
    world.score += ORB.rainbowScore * world.combo;
    world.shieldTimer = ORB.shieldSeconds;
    addPopup(world, orb.x, orb.y - 18, `RAINBOW +${ORB.rainbowScore * world.combo}`, '#ff7ae0');
    burst(world, orb.x, orb.y, '#ff7ae0', 22, 260);
    world.events.push('rainbow');
  } else {
    const points = orbScore(world.combo);
    world.score += points;
    addPopup(world, orb.x, orb.y - 18, `+${points}`, '#ffd23f');
    burst(world, orb.x, orb.y, '#ffd23f', 10, 170);
    world.events.push('pickup');
  }
  if (world.waveOrbs >= WAVE.advanceOrbs || world.waveTimer >= WAVE.advanceSeconds) {
    advanceWave(world);
  }
}

function hitAsteroid(world, rock) {
  if (world.shieldTimer > 0) {
    world.shieldTimer = 0;
    burst(world, world.player.x, world.player.y, '#7ae0ff', 26, 300);
    addPopup(world, world.player.x, world.player.y - 30, 'SHIELD!', '#7ae0ff');
    world.events.push('shieldBreak');
    return;
  }
  world.lives -= 1;
  world.stunTimer = PLAYER.stunSeconds;
  world.invulnerableTimer = PLAYER.invulnerableSeconds;
  world.flashTimer = 0.35;
  world.chain = 0;
  world.combo = 1;
  burst(world, world.player.x, world.player.y, '#ff2ea6', 30, 320);
  burst(world, world.player.x, world.player.y, '#22e6ff', 16, 240);
  world.events.push('hit');
  if (world.lives <= 0) {
    world.mode = 'over';
    world.finalScore = world.score;
    if (world.score > world.best) {
      world.best = world.score;
      saveBest(world);
    }
    world.events.push('gameOver');
  }
}

export function fireBlast(world) {
  if (world.energy < BLAST.cost || world.mode !== 'playing') return false;
  world.energy -= BLAST.cost;
  const ship = world.player;
  let kills = 0;
  world.asteroids = world.asteroids.filter((rock) => {
    if (distance(ship, rock) <= BLAST.radius + rock.radius) {
      burst(world, rock.x, rock.y, '#ff2ea6', 14, 260);
      kills += 1;
      return false;
    }
    return true;
  });
  world.score += kills * BLAST.killScore;
  burst(world, ship.x, ship.y, '#22e6ff', 18, 380);
  world.events.push('blast');
  return true;
}

export function startGame(world) {
  world.mode = 'playing';
  world.score = 0;
  world.lives = PLAYER.startLives;
  world.wave = 1;
  world.combo = 1;
  world.chain = 0;
  world.chainTimer = 0;
  world.orbsCollected = 0;
  world.waveTimer = 0;
  world.waveOrbs = 0;
  world.energy = BLAST.maxEnergy;
  world.shieldTimer = 0;
  world.flashTimer = 0;
  world.stunTimer = 0;
  world.invulnerableTimer = 0;
  world.spawnTimer = 0.8;
  world.patternIndex = 0;
  world.asteroids = [];
  world.orbs = [];
  world.particles = [];
  world.popups = [];
  world.banner = 'WAVE 1';
  world.bannerTimer = WAVE.bannerSeconds;
  world.player.x = VIEW_WIDTH / 2;
  world.player.y = VIEW_HEIGHT * 0.62;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.trail = [];
  spawnOrb(world);
  spawnOrb(world);
  world.events.push('start');
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  for (const star of world.stars) {
    star.twinkle += dt * 2;
    star.x -= star.depth * 8 * dt;
    if (star.x < 0) star.x += VIEW_WIDTH;
  }
  for (const blob of world.nebula) {
    blob.x += blob.drift * dt;
    if (blob.x < -blob.radius) blob.x = VIEW_WIDTH + blob.radius;
    if (blob.x > VIEW_WIDTH + blob.radius) blob.x = -blob.radius;
  }
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const popup of world.popups) {
    popup.y -= 34 * dt;
    popup.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.flashTimer > 0) world.flashTimer -= dt;
  if (world.stunTimer > 0) world.stunTimer -= dt;
  if (world.invulnerableTimer > 0) world.invulnerableTimer -= dt;
  if (world.shieldTimer > 0) world.shieldTimer -= dt;
  if (world.chainTimer > 0) {
    world.chainTimer -= dt;
    if (world.chainTimer <= 0) {
      world.chain = 0;
      world.combo = 1;
    }
  }
  if (world.mode !== 'playing') return;

  world.waveTimer += dt;
  if (world.waveTimer >= WAVE.advanceSeconds) advanceWave(world);

  const ship = world.player;
  const stunned = world.stunTimer > 0;
  if (!stunned) {
    let ax = 0;
    let ay = 0;
    if (input.held('left')) ax -= 1;
    if (input.held('right')) ax += 1;
    if (input.held('up')) ay -= 1;
    if (input.held('down')) ay += 1;
    if (ax !== 0 || ay !== 0) {
      const length = Math.sqrt(ax * ax + ay * ay);
      ship.vx += (ax / length) * PLAYER.accel * dt;
      ship.vy += (ay / length) * PLAYER.accel * dt;
    } else if (input.pointer.inside) {
      const dx = input.pointer.x - ship.x;
      const dy = input.pointer.y - ship.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 8) {
        const pull = Math.min(1, dist / 140);
        ship.vx += (dx / dist) * PLAYER.accel * 0.7 * pull * dt;
        ship.vy += (dy / dist) * PLAYER.accel * 0.7 * pull * dt;
      }
    }
  }
  ship.vx *= Math.pow(PLAYER.drag, dt * 60);
  ship.vy *= Math.pow(PLAYER.drag, dt * 60);
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > PLAYER.maxSpeed) {
    ship.vx = (ship.vx / speed) * PLAYER.maxSpeed;
    ship.vy = (ship.vy / speed) * PLAYER.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(VIEW_WIDTH - 24, ship.x));
  ship.y = Math.max(70, Math.min(VIEW_HEIGHT - 24, ship.y));
  if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > PLAYER.trailLength) ship.trail.shift();

  world.energy = Math.min(BLAST.maxEnergy, world.energy + BLAST.regenPerSecond * dt);
  if (input.pressed('blast') || input.clicked) fireBlast(world);

  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.patternTimer += 1;
    if (world.patternTimer % 3 === 0) spawnPattern(world);
    else spawnAsteroid(world, pick(world.rng, ['left', 'right', 'top', 'bottom']));
    world.spawnTimer = spawnIntervalForWave(world.wave);
  }
  if (world.orbs.length < 3 && world.rng() < dt * 0.9) spawnOrb(world);

  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rotation += rock.spin * dt;
  }
  world.asteroids = world.asteroids.filter(
    (rock) => rock.x > -90 && rock.x < VIEW_WIDTH + 90 && rock.y > -90 && rock.y < VIEW_HEIGHT + 90,
  );

  for (const orb of world.orbs) {
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    orb.pulse += dt * 5;
    orb.hue = (orb.hue + dt * 140) % 360;
  }
  const keptOrbs = [];
  for (const orb of world.orbs) {
    if (orb.x < -60 || orb.x > VIEW_WIDTH + 60) {
      if (world.chain > 0) {
        world.chain = 0;
        world.combo = 1;
        addPopup(world, ship.x, ship.y - 34, 'COMBO LOST', '#9fb4d8');
      }
      continue;
    }
    keptOrbs.push(orb);
  }
  world.orbs = keptOrbs;

  // Collisions: orbs first (points), then asteroids (lives).
  const remainingOrbs = [];
  for (const orb of world.orbs) {
    if (distance(ship, orb) <= ship.radius + orb.radius + 4) collectOrb(world, orb);
    else remainingOrbs.push(orb);
  }
  world.orbs = remainingOrbs;

  if (world.invulnerableTimer <= 0 && world.mode === 'playing') {
    for (const rock of world.asteroids) {
      const dist = distance(ship, rock);
      if (dist <= ship.radius + rock.radius) {
        hitAsteroid(world, rock);
        world.asteroids = world.asteroids.filter((r) => r !== rock);
        break;
      }
      if (!rock.nearAwarded && dist <= ship.radius + rock.radius + ASTEROID.nearMissBand) {
        const movingAway = (rock.vx * (ship.x - rock.x) + rock.vy * (ship.y - rock.y)) < 0;
        if (movingAway) {
          rock.nearAwarded = true;
          world.score += ASTEROID.nearMissScore;
          addPopup(world, ship.x, ship.y - 30, 'CLOSE! +5', '#7ae0ff');
          world.events.push('closeCall');
        }
      }
    }
  }
}
