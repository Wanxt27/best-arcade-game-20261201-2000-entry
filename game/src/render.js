// NEON COMET — Arcade Rush: all canvas drawing.
// One job: turn the world state into a neon arcade cabinet picture —
// starfield, grid floor, ship, asteroids, orbs, particles, HUD,
// banners and the title / game-over screens. No game rules live here.

import { VIEW_WIDTH, VIEW_HEIGHT, PALETTE, BLAST } from './config.js';

const FONT = '"Courier New", ui-monospace, monospace';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarShape(ctx, x, y, radius, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, PALETTE.spaceTop);
  gradient.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  for (const blob of world.nebula) {
    const glow = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.radius);
    glow.addColorStop(0, `hsla(${blob.hue}, 90%, 55%, 0.13)`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(blob.x - blob.radius, blob.y - blob.radius, blob.radius * 2, blob.radius * 2);
  }

  // Neon grid floor glow along the bottom of the cabinet.
  ctx.save();
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1;
  const horizon = VIEW_HEIGHT * 0.78;
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12) * VIEW_WIDTH;
    ctx.beginPath();
    ctx.moveTo(VIEW_WIDTH / 2 + (x - VIEW_WIDTH / 2) * 0.25, horizon);
    ctx.lineTo(x, VIEW_HEIGHT);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = horizon + (i * i * (VIEW_HEIGHT - horizon)) / 16;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();

  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha * star.depth;
    ctx.fillStyle = PALETTE.starWhite;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world) {
  const ship = world.player;
  if (world.mode === 'over') return;
  const blink = world.invulnerableTimer > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return;

  // Comet trail: fading cyan ribbon behind the ship.
  const trail = ship.trail;
  for (let i = 0; i < trail.length; i++) {
    const point = trail[i];
    const t = i / trail.length;
    ctx.globalAlpha = t * 0.5;
    ctx.fillStyle = PALETTE.trailCyan;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2 + t * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.shadowColor = PALETTE.shipCyan;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.shipCyan;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 14);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shipCore;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (world.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(122, 224, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#7ae0ff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30 + Math.sin(world.time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rotation);
  ctx.shadowColor = PALETTE.asteroidMagenta;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = PALETTE.asteroidMagenta;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(163, 18, 110, 0.55)';
  ctx.beginPath();
  const count = rock.vertices.length;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = rock.radius * rock.vertices[i];
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 120, 200, 0.85)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, orb) {
  const pulse = 1 + Math.sin(orb.pulse) * 0.15;
  if (orb.rainbow) {
    drawStarShape(ctx, orb.x, orb.y, orb.radius * 1.15 * pulse, `hsl(${orb.hue}, 100%, 65%)`, 26);
    ctx.save();
    ctx.strokeStyle = `hsla(${orb.hue}, 100%, 75%, 0.9)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    drawStarShape(ctx, orb.x, orb.y, orb.radius * pulse, PALETTE.orbGold, 20);
    ctx.fillStyle = PALETTE.orbGoldCore;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.fillStyle = popup.color;
    ctx.shadowColor = popup.color;
    ctx.shadowBlur = 10;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.restore();
}

function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.shipCyan;
  ctx.shadowColor = PALETTE.shipCyan;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Score, big and centred at the top.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textWhite;
  ctx.shadowColor = PALETTE.shipCyan;
  ctx.shadowBlur = 14;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_WIDTH / 2, 52);
  ctx.shadowBlur = 0;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('SCORE', VIEW_WIDTH / 2, 24);
  if (world.combo > 1) {
    ctx.fillStyle = PALETTE.orbGold;
    ctx.shadowColor = PALETTE.orbGold;
    ctx.shadowBlur = 12;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`x${world.combo} COMBO`, VIEW_WIDTH / 2 + 170, 48);
    ctx.shadowBlur = 0;
  }
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, VIEW_WIDTH / 2, 74);
  ctx.restore();

  // Lives as ship icons in the top-left corner.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('LIVES', 24, 24);
  for (let i = 0; i < world.lives; i++) {
    drawShipIcon(ctx, 40 + i * 30, 44, 1);
  }
  ctx.restore();

  // Wave number, top-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textWhite;
  ctx.shadowColor = PALETTE.asteroidMagenta;
  ctx.shadowBlur = 12;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`WAVE ${world.wave}`, VIEW_WIDTH - 24, 44);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('WAVE', VIEW_WIDTH - 24, 24);
  ctx.restore();

  // Energy bar for the pulse blast, bottom-left.
  ctx.save();
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('PULSE [SPACE]', 24, VIEW_HEIGHT - 44);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, 24, VIEW_HEIGHT - 36, 180, 12, 6);
  ctx.fill();
  const ratio = world.energy / BLAST.maxEnergy;
  ctx.fillStyle = ratio >= BLAST.cost / BLAST.maxEnergy ? PALETTE.shipCyan : PALETTE.dangerRed;
  roundRect(ctx, 24, VIEW_HEIGHT - 36, 180 * ratio, 12, 6);
  ctx.fill();
  ctx.restore();

  if (world.shieldTimer > 0) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7ae0ff';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`SHIELD ${Math.ceil(world.shieldTimer)}s`, 24, VIEW_HEIGHT - 58);
    ctx.restore();
  }
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  const alpha = Math.min(1, world.bannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.orbGold;
  ctx.shadowColor = PALETTE.orbGold;
  ctx.shadowBlur = 24;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(world.banner, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 40);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textWhite;
  ctx.shadowColor = PALETTE.shipCyan;
  ctx.shadowBlur = 30;
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('NEON COMET', VIEW_WIDTH / 2, 250);
  ctx.shadowColor = PALETTE.asteroidMagenta;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.asteroidMagenta;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('— ARCADE RUSH —', VIEW_WIDTH / 2, 312);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.textWhite;
  ctx.font = `bold 24px ${FONT}`;
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW_WIDTH / 2, 400);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('WASD / ARROWS or MOUSE to fly  •  SPACE / CLICK to pulse-blast', VIEW_WIDTH / 2, 452);
  ctx.fillText('Grab gold stars to build your combo  •  Dodge the magenta rocks', VIEW_WIDTH / 2, 482);
  ctx.fillText('P pauses  •  R restarts after game over', VIEW_WIDTH / 2, 512);
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.orbGold;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`BEST SCORE  ${world.best}`, VIEW_WIDTH / 2, 606);
  }
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 2, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const panelW = 560;
  const panelH = 340;
  const px = (VIEW_WIDTH - panelW) / 2;
  const py = (VIEW_HEIGHT - panelH) / 2 - 20;
  ctx.fillStyle = PALETTE.panelBg;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.shadowColor = PALETTE.panelEdge;
  ctx.shadowBlur = 24;
  roundRect(ctx, px, py, panelW, panelH, 18);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dangerRed;
  ctx.shadowColor = PALETTE.dangerRed;
  ctx.shadowBlur = 18;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, py + 78);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, py + 128);
  ctx.fillStyle = PALETTE.textWhite;
  ctx.shadowColor = PALETTE.shipCyan;
  ctx.shadowBlur = 14;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText(String(world.finalScore), VIEW_WIDTH / 2, py + 192);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.orbGold;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`BEST  ${world.best}`, VIEW_WIDTH / 2, py + 238);
  ctx.fillStyle = PALETTE.textWhite;
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('PRESS R TO PLAY AGAIN', VIEW_WIDTH / 2, py + 292);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 2, 12, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textWhite;
  ctx.shadowColor = PALETTE.shipCyan;
  ctx.shadowBlur = 20;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to resume', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 44);
  ctx.restore();
}

function drawScanlines(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#000000';
  for (let y = 0; y < VIEW_HEIGHT; y += 4) {
    ctx.fillRect(0, y, VIEW_WIDTH, 1);
  }
  ctx.restore();
  const vignette = ctx.createRadialGradient(
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.45,
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.95,
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

export function renderWorld(ctx, world) {
  drawBackground(ctx, world);
  for (const orb of world.orbs) drawOrb(ctx, orb);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  drawShip(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'over') drawGameOver(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  if (world.flashTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, world.flashTimer * 1.4);
    ctx.fillStyle = '#ff2ea6';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.restore();
  }
  drawScanlines(ctx);
}
