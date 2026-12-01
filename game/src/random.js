// NEON COMET — Arcade Rush: a small seeded random generator.
// One job: deterministic randomness, so staged screenshots and the
// self-test always place the same stars, asteroids and orbs.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// A random number in [min, max) from a generator function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// A random integer in [min, max] from a generator function.
export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick one entry from an array with a generator function.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
