# NEON COMET — Arcade Rush

[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Wanxt27/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Wanxt27/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original neon arcade game for the make.fun "Make the best arcade game"
bounty (`best-arcade-game-20261201-2000`, $100, top 50 share it).

## The game

Pilot a comet-ship through a neon asteroid field. Survive the waves,
grab gold star orbs to build a x2/x3/x4 combo, and chase the high score.
Three lives — then the game-over panel shows your final score.

- **Move:** WASD / arrow keys (smooth inertia) or follow the mouse
- **Pulse blast:** Space or click — a short-range shockwave that shatters
  nearby asteroids, fuelled by an energy bar that recharges
- **Collect:** gold star orbs for points; chain pickups without a miss to
  raise the combo. Rare rainbow orbs give bonus points plus a shield
- **Threat:** magenta asteroids drift and accelerate across the field;
  each wave raises their speed, size and spawn rate, and adds a new
  attack pattern (streams, spirals, cross-fire). A near-miss dodge pays
  a "CLOSE!" bonus
- **Waves:** the wave counter advances every 25 seconds or every 40 orbs,
  with a "WAVE N" banner each time
- **Sound:** fully synthesized WebAudio effects — pickup blips that rise
  with the combo, pulse zaps, collision thuds, wave fanfares, a game-over
  jingle. No audio files

## HUD (visible in every screenshot)

Big score at the top centre with the combo multiplier, lives as ship
icons in the top-left corner, wave number top-right, an energy bar for
the pulse blast, and a high-score line. The game-over panel shows the
final score, the best score, and "press R to play again".

## Play it

Serve `game/` with any static server and open `index.html` in a desktop
browser — no network requests, no build step:

```sh
node serve.ts
# open http://localhost:8080
```

Staged views for screenshots (real renders of the game code):

- `?shot=title` — attract screen, score 0, 3 lives, wave 1
- `?shot=play` — mid-play, wave 3, combo x3, orbs and asteroids on screen
- `?shot=danger` — wave 5, 1 life left, dense asteroid stream
- `?shot=over` — game-over panel with the final score
- `?selftest=1` — runs the game's internal rule checks and reports
  pass/fail in the page

## Structure

- `game/index.html` — the cabinet page, loads the game as ES modules
- `game/src/main.js` — bootstrap, game loop, mode transitions
- `game/src/config.js` — tuning constants, palette, difficulty curves
- `game/src/world.js` — entities and rules: ship, asteroids, orbs,
  waves, combo scoring, collisions, lives, shield, blast
- `game/src/render.js` — all canvas drawing: starfield, ship, HUD,
  banners, title and game-over screens
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/random.js` — seeded random generator
- `game/src/shots.js` — staged screenshot states and the self-test
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
