// The surface view: what the rover sees when it is set down. A cutaway of the ground, drawn
// from the world's own kind and seed, with the lander, the rover at work, the marks where it
// has dug, and the sky overhead — airless and full of stars, or banded with weather.

import { makeRandom } from '../random.js';
import { FACE, INK, PAPER, fit, figure, label, num, panel, rule, text } from './ink.js';
import { drawRover } from './ship.js';
import { withAlpha } from './worlds.js';

/** The ground's profile across `w` pixels: one height per column, from the world's seed. */
export function groundProfile(world, w, baseline, roughness) {
  const random = makeRandom((world.seed ?? 1) * 104729);
  const points = [];
  let h = baseline;
  let drift = 0;
  for (let x = 0; x <= w; x += 8) {
    drift += (random() - 0.5) * roughness;
    drift *= 0.86;
    h += drift;
    h = Math.max(baseline - 92, Math.min(baseline + 54, h));
    points.push({ x, y: h });
  }
  return points;
}

/** The whole surface scene for the world the rover is on. */
export function drawSurface(ctx, box, run) {
  const world = run.at;
  const kind = world.kind;
  const random = makeRandom((world.seed ?? 1) * 7717);
  const horizon = box.y + box.h * 0.34;

  drawSky(ctx, box, kind, horizon, random);
  const profile = groundProfile(world, box.w, horizon + 92, kind.face === 'dunes' ? 30 : kind.face === 'craters' ? 38 : 22);
  drawGround(ctx, box, kind, profile, horizon);
  drawDigs(ctx, box, world, profile);
  drawLander(ctx, box, profile, 0.14);
  drawRoverAt(ctx, box, profile, 0.58, run);
}

/** The sky: stars where there is no air, bands of weather where there is. */
function drawSky(ctx, box, kind, horizon, random) {
  const sky = ctx.createLinearGradient(0, box.y, 0, horizon);
  if (kind.atmos) {
    sky.addColorStop(0, withAlpha(kind.wash, 0.95));
    sky.addColorStop(1, withAlpha(kind.ink, 0.42));
  } else {
    sky.addColorStop(0, '#171322');
    sky.addColorStop(1, withAlpha(kind.ink, 0.72));
  }
  ctx.fillStyle = sky;
  ctx.fillRect(box.x, box.y, box.w, horizon - box.y);
  if (!kind.atmos) {
    for (let i = 0; i < 220; i += 1) {
      const x = box.x + random() * box.w;
      const y = box.y + random() * (horizon - box.y);
      const r = random() * 1.3 + 0.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha('#ffffff', 0.25 + random() * 0.6);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 7; i += 1) {
      const y = box.y + (i / 7) * (horizon - box.y);
      ctx.fillStyle = withAlpha(kind.ink, 0.06 + random() * 0.08);
      ctx.fillRect(box.x, y, box.w, (horizon - box.y) / 9);
    }
  }
  // The parent star, low and pale, and a moon if the kind keeps one.
  const sx = box.x + box.w * 0.47;
  const sy = box.y + (horizon - box.y) * 0.3;
  ctx.beginPath();
  ctx.arc(sx, sy, 17, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha('#f8e6b4', 0.92);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, 30, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha('#f8e6b4', 0.16);
  ctx.fill();
  if (kind.moons > 0) {
    ctx.beginPath();
    ctx.arc(box.x + box.w * 0.66, box.y + (horizon - box.y) * 0.3, 26, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha('#efe3c6', 0.5);
    ctx.fill();
    ctx.strokeStyle = withAlpha('#efe3c6', 0.75);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Far ridges, two ranges of them, so the ground has a distance to it.
  for (let range = 0; range < 2; range += 1) {
    ctx.beginPath();
    ctx.moveTo(box.x, horizon + 4);
    let h = horizon - 18 - range * 16;
    for (let x = 0; x <= box.w; x += 26) {
      h += (random() - 0.5) * (30 - range * 10);
      h = Math.max(horizon - 64 + range * 20, Math.min(horizon - 2, h));
      ctx.lineTo(box.x + x, h);
    }
    ctx.lineTo(box.x + box.w, horizon + 4);
    ctx.closePath();
    ctx.fillStyle = withAlpha(kind.ink, range === 0 ? 0.3 : 0.5);
    ctx.fill();
  }
}

/** The ground: the profile filled in the kind's ink, with a lit crust along the top. */
function drawGround(ctx, box, kind, profile, horizon) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(box.x, box.y + box.h);
  for (const p of profile) ctx.lineTo(box.x + p.x, p.y);
  ctx.lineTo(box.x + box.w, box.y + box.h);
  ctx.closePath();
  const ground = ctx.createLinearGradient(0, horizon, 0, box.y + box.h);
  ground.addColorStop(0, kind.wash);
  ground.addColorStop(1, kind.ink);
  ctx.fillStyle = ground;
  ctx.fill();
  ctx.beginPath();
  for (const p of profile) ctx.lineTo(box.x + p.x, p.y);
  ctx.strokeStyle = withAlpha('#fff3d6', 0.65);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // Strata: the cutaway the Hall's charts always draw under a surveyed surface.
  for (let band = 1; band <= 4; band += 1) {
    ctx.beginPath();
    for (const p of profile) ctx.lineTo(box.x + p.x, p.y + band * 26);
    ctx.strokeStyle = withAlpha('#2b2219', 0.12);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The cutaway's depth scale: the Hall's charts rule the ground in soundings, so a reader can
 * see how deep the rover had to go for what it brought up.
 */
function drawSoundings(ctx, box, profile) {
  const top = Math.min(...profile.map((p) => p.y));
  ctx.save();
  for (let d = 1; d <= 6; d += 1) {
    const y = top + d * 42;
    if (y > box.y + box.h - 96) break;
    ctx.beginPath();
    ctx.moveTo(box.x + 14, y);
    ctx.lineTo(box.x + box.w - 14, y);
    ctx.strokeStyle = withAlpha('#2b2219', 0.14);
    ctx.setLineDash([2, 7]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, `${d * 20} m`, box.x + 16, y - 4, { size: 10, weight: '700', ink: withAlpha('#2b2219', 0.42), face: FACE.figures });
  }
  ctx.restore();
}

/** A dig mark for every finding taken from this world, each sunk to the depth it came from. */
function drawDigs(ctx, box, world, profile) {
  const found = world.found ?? [];
  drawSoundings(ctx, box, profile);
  found.forEach((entry, i) => {
    const t = (i + 1) / (found.length + 1);
    const col = Math.min(profile.length - 1, Math.round(t * (profile.length - 1)));
    const p = profile[col];
    const x = box.x + p.x;
    const newest = i === found.length - 1;
    // A rarer finding lay deeper: the shaft is as long as the class is rare.
    const depth = 34 + entry.rarity * 30 + (newest ? 18 : 0);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, p.y);
    ctx.lineTo(x, p.y + depth);
    ctx.strokeStyle = withAlpha(entry.ink, newest ? 1 : 0.7);
    ctx.lineWidth = newest ? 3.4 : 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, p.y + depth, newest ? 9 : 6, 0, Math.PI * 2);
    ctx.fillStyle = entry.ink;
    ctx.fill();
    ctx.strokeStyle = withAlpha('#fff3d6', 0.85);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, entry.label.toUpperCase(), x, p.y + depth + 20, {
      size: 9.5, weight: '700', ink: withAlpha('#2b2219', 0.62), align: 'center', face: FACE.plain, track: 0.6,
    });
    if (newest) {
      const line = entry.name.toUpperCase();
      ctx.font = `700 14px ${FACE.plain}`;
      const w = ctx.measureText(line).width + 20;
      panel(ctx, x - w / 2, p.y - 34, w, 24, { fill: withAlpha('#f8f1dd', 0.95), edge: entry.ink, radius: 2 });
      text(ctx, line, x, p.y - 17, { size: 14, weight: '700', ink: INK.main, align: 'center', face: FACE.plain, track: 0.8 });
    }
    ctx.restore();
  });
}

/** The boat that put the rover down, standing on its legs where it landed. */
function drawLander(ctx, box, profile, at) {
  const col = Math.min(profile.length - 1, Math.round(at * (profile.length - 1)));
  const p = profile[col];
  const x = box.x + p.x;
  const y = p.y;
  ctx.save();
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x - 28, y); ctx.lineTo(x - 12, y - 30);
  ctx.moveTo(x + 28, y); ctx.lineTo(x + 12, y - 30);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 23, y - 30);
  ctx.lineTo(x + 23, y - 30);
  ctx.lineTo(x + 15, y - 55);
  ctx.lineTo(x - 15, y - 55);
  ctx.closePath();
  ctx.fillStyle = '#efe3c6';
  ctx.fill();
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 62, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c24a';
  ctx.fill();
  ctx.restore();
}

/** The rover at work, with the track it has cut from the lander. */
function drawRoverAt(ctx, box, profile, at, run) {
  const col = Math.min(profile.length - 1, Math.round(at * (profile.length - 1)));
  const p = profile[col];
  ctx.save();
  ctx.beginPath();
  for (let i = Math.round(0.14 * (profile.length - 1)); i <= col; i += 1) {
    ctx.lineTo(box.x + profile[i].x, profile[i].y + 3);
  }
  ctx.strokeStyle = withAlpha('#2b2219', 0.4);
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  drawRover(ctx, box.x + p.x, p.y - 16, 2.3);
  void run;
}

/** The three panels the surface view carries, over the scene. */
export function drawSurfacePanels(ctx, box, run) {
  const world = run.at;
  const found = world.found ?? [];
  const last = found[found.length - 1];
  panel(ctx, box.x + 18, box.y + 16, 300, 96, { fill: withAlpha('#f8f1dd', 0.94) });
  label(ctx, 'the rover is down on', box.x + 32, box.y + 38);
  text(ctx, fit(ctx, world.name, 272, { size: 23, weight: '700', face: FACE.hand }), box.x + 32, box.y + 64, { size: 23, weight: '700', ink: INK.main, face: FACE.hand });
  text(ctx, `${world.kind.name} · arc ${world.reach} · pays ×${world.reach}`, box.x + 32, box.y + 82, { size: 12, weight: '600', ink: INK.soft, face: FACE.plain });
  text(ctx, fit(ctx, world.kind.blurb, 272, { size: 12.5, weight: '500', face: FACE.hand }), box.x + 32, box.y + 100, { size: 12.5, weight: '500', ink: INK.soft, face: FACE.hand });

  if (last !== undefined) {
    const w = 330;
    panel(ctx, box.x + box.w - w - 18, box.y + 16, w, 112, { fill: withAlpha('#f8f1dd', 0.94) });
    label(ctx, 'the rover turned up', box.x + box.w - w - 4, box.y + 38);
    text(ctx, `${last.label} · ${last.name}`, box.x + box.w - w - 4, box.y + 60, { size: 15, weight: '700', ink: last.ink, face: FACE.plain });
    figure(ctx, `+${num(last.value)}`, box.x + box.w - w - 4, box.y + 94, 30, INK.main);
    rule(ctx, box.x + box.w - w - 4, box.y + 102, box.x + box.w - 32);
    text(ctx, last.line, box.x + box.w - w - 4, box.y + 120, { size: 11.5, weight: '700', ink: INK.soft, face: FACE.figures });
  }

  panel(ctx, box.x + 18, box.y + box.h - 86, box.w - 36, 68, { fill: withAlpha('#2b2219', 0.86), edge: '#2b2219' });
  const digs = found.length;
  text(ctx, 'DUG HERE', box.x + 40, box.y + box.h - 62, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.6), face: FACE.plain, track: 1.4 });
  figure(ctx, `${digs}`, box.x + 40, box.y + box.h - 34, 26, '#f2e6c8');
  text(ctx, `of ${digs + world.held} the plate read here`, box.x + 74, box.y + box.h - 34, { size: 12, weight: '600', ink: withAlpha('#f2e6c8', 0.72), face: FACE.plain });
  text(ctx, 'A LANDING COSTS 6 AIR AND 3 DAYS · THE ROVER REACHES WHAT A SCAN CANNOT', box.x + box.w - 40, box.y + box.h - 44, {
    size: 13, weight: '700', ink: withAlpha('#f2e6c8', 0.9), align: 'right', face: FACE.plain, track: 0.8,
  });
  void PAPER;
}
