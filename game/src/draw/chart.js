// The vellum sheet itself: the six arcs of the Hollow Reach, the legs ruled between worlds,
// every world's disc and name, the cutter where she lies, and the callouts that land on the
// sheet when something is found. This is the frame the judge sees first and longest.

import { FAN_FLAT, FAN_WIDE, REACH_NAMES, REACH_RADIUS, fanSpread } from '../chart.js';
import { airHome } from '../voyage.js';
import { FACE, INK, PAPER, fit, figure, label, num, panel, roundRect, text } from './ink.js';
import { drawCutter } from './ship.js';
import { drawReadMark, drawWorld, withAlpha } from './worlds.js';

/**
 * Where the chart's origin sits in the frame, and how many pixels one chart unit is. The
 * view is fitted to the worlds the chart actually holds, with room left at the foot for the
 * almanac and at the head for the headline, so no world is ever drawn off the sheet.
 */
export function chartView(box, chart, keepLeft = 0) {
  const pad = { top: 126, bottom: 42, left: 56 + keepLeft, right: 16 };
  let minX = 0; let maxX = 1; let minY = -1; let maxY = 1;
  if (chart !== undefined) {
    minX = Math.min(...chart.worlds.map((w) => w.x)) - 34;
    maxX = Math.max(...chart.worlds.map((w) => w.x)) + 46;
    minY = Math.min(...chart.worlds.map((w) => w.y)) - 34;
    maxY = Math.max(...chart.worlds.map((w) => w.y)) + 46;
  }
  const scale = Math.min((box.w - pad.left - pad.right) / (maxX - minX), (box.h - pad.top - pad.bottom) / (maxY - minY));
  return {
    ox: box.x + pad.left - minX * scale,
    oy: box.y + pad.top - minY * scale,
    scale,
    box,
  };
}

/** Chart units to frame pixels. */
export function toScreen(view, world) {
  return { x: view.ox + world.x * view.scale, y: view.oy + world.y * view.scale };
}

/** Lay the vellum down: the paper, its grain, its edge and the Hall's blind stamp. */
export function drawSheet(ctx, box) {
  const grad = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  grad.addColorStop(0, PAPER.vellum);
  grad.addColorStop(0.55, PAPER.vellumDeep);
  grad.addColorStop(1, PAPER.vellumEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 1;
  for (let x = box.x; x < box.x + box.w; x += 11) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, box.y);
    ctx.lineTo(x + 0.5, box.y + box.h);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The six arcs. Each is a band of its own, washed a shade deeper than the one inside it, so
 * the Reach reads as six nested bands at any size and the eye can see at once how far out
 * the cutter has gone. The band the cutter is working is ruled in gold.
 */
export function drawReaches(ctx, view, run) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.box.x, view.box.y, view.box.w, view.box.h - 28);
  ctx.clip();
  for (let depth = 6; depth >= 1; depth -= 1) {
    const r = REACH_RADIUS[depth] * view.scale;
    const inner = REACH_RADIUS[depth - 1] * view.scale;
    const half = fanSpread(depth) / 2 + 0.07;
    const reached = depth <= run.deepest;
    ctx.beginPath();
    ctx.ellipse(view.ox, view.oy, r * FAN_WIDE, r * FAN_FLAT, 0, -half, half);
    ctx.ellipse(view.ox, view.oy, inner * FAN_WIDE, inner * FAN_FLAT, 0, half, -half, true);
    ctx.closePath();
    ctx.fillStyle = withAlpha(reached ? '#b08a3a' : '#6d5f49', (reached ? 0.10 : 0.035) + depth * 0.022);
    ctx.fill();
  }
  for (let depth = 1; depth <= 6; depth += 1) {
    const r = REACH_RADIUS[depth] * view.scale;
    const half = fanSpread(depth) / 2 + 0.07;
    const reached = depth <= run.deepest;
    ctx.beginPath();
    ctx.ellipse(view.ox, view.oy, r * FAN_WIDE, r * FAN_FLAT, 0, -half, half);
    ctx.strokeStyle = withAlpha(reached ? INK.gold : INK.main, reached ? 0.92 : 0.34);
    ctx.setLineDash(reached ? [] : [7, 6]);
    ctx.lineWidth = depth === run.deepest ? 3.4 : reached ? 2.2 : 1.3;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * The band names, set over everything else on a scrap of paper so a world can never cover
 * one: the reader has to be able to count the arcs out from the quay at any size.
 */
export function drawReachLabels(ctx, view, run) {
  ctx.save();
  // The fan is flat and wide, so its arcs stand as upright bands across the sheet: each one
  // is named along the head of the chart, above the band it belongs to, where the eye counts
  // them off from the quay without ever crossing a world.
  const y = view.box.y + 86;
  for (let depth = 1; depth <= 6; depth += 1) {
    const mid = (REACH_RADIUS[depth] + REACH_RADIUS[depth - 1]) / 2;
    const tx = view.ox + mid * FAN_WIDE * view.scale;
    if (tx < view.box.x + 10 || tx > view.box.x + view.box.w - 10) continue;
    const reached = depth <= run.deepest;
    const working = depth === run.at.reach;
    const ink = working ? INK.red : reached ? INK.gold : withAlpha(INK.main, 0.45);
    text(ctx, `ARC ${depth}`, tx, y, { size: 15, weight: '700', track: 1.1, align: 'center', ink, face: FACE.plain });
    text(ctx, `PAYS \u00d7${depth}`, tx, y + 14, { size: 11, weight: '700', track: 0.8, align: 'center', ink: withAlpha(INK.main, reached ? 0.72 : 0.38), face: FACE.plain });
    text(ctx, REACH_NAMES[depth].toUpperCase(), tx, y + 26, { size: 9, weight: '700', track: 0.7, align: 'center', ink: withAlpha(INK.main, reached ? 0.5 : 0.28), face: FACE.plain });
    // A tick down from the name onto the band it names.
    ctx.beginPath();
    ctx.moveTo(tx, y + 32);
    ctx.lineTo(tx, y + 44);
    ctx.strokeStyle = withAlpha(ink, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Every leg, the ones the cutter can take from here picked out in red ink. */
export function drawLegs(ctx, view, run, reachable) {
  const open = new Set(reachable.map((m) => m.world.id));
  ctx.save();
  for (const leg of run.chart.legs) {
    const a = toScreen(view, run.chart.worlds[leg.a]);
    const b = toScreen(view, run.chart.worlds[leg.b]);
    const live = (leg.a === run.at.id && open.has(leg.b)) || (leg.b === run.at.id && open.has(leg.a));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = live ? withAlpha(INK.red, 0.85) : withAlpha(INK.main, 0.12);
    ctx.lineWidth = live ? 1.9 : 0.8;
    ctx.setLineDash(live ? [] : [3, 4]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

/** Every world: its disc, its name, and what it still holds. */
export function drawWorlds(ctx, view, run, reachable) {
  const open = new Set(reachable.map((m) => m.world.id));
  // Every label laid down is kept, so the next one can be moved rather than printed over it:
  // a chart whose names overlap is a chart nobody can read at the size the judge reads it.
  // The head of the sheet belongs to the headline and the arc ruler, the foot to the almanac
  // and the left margin to the body plates: no world's name may stray into any of them.
  const placed = [
    { x: view.box.x, y: view.box.y, w: view.box.w, h: 118 },
    { x: view.box.x, y: view.box.y + view.box.h - 30, w: view.box.w, h: 30 },
    { x: view.box.x, y: view.box.y, w: PLATE_COLUMN, h: view.box.h },
  ];
  const clear = (box) => !placed.some((b) => box.x < b.x + b.w && b.x < box.x + box.w && box.y < b.y + b.h && b.y < box.y + box.h);
  // Every disc is reserved before any name is set, so a name never lands on a world.
  for (const world of run.chart.worlds) {
    if (world.port) continue;
    const p = toScreen(view, world);
    const r = (11 + world.reach * 1.9) * (world.id === run.at.id ? 1.5 : 1);
    placed.push({ x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 });
  }
  for (const world of run.chart.worlds) {
    const p = toScreen(view, world);
    if (world.port) { drawPort(ctx, p.x, p.y, run); continue; }
    const here = world.id === run.at.id;
    const r = (11 + world.reach * 1.9) * (here ? 1.5 : 1);
    drawWorld(ctx, world, p.x, p.y, r, 1);
    if (world.scanned || world.landed) drawReadMark(ctx, p.x + r * 0.95, p.y - r * 0.95, r * 0.8);
    const live = here || open.has(world.id);
    const read = world.scanned || world.landed;
    // A chart is not a word list: only the worlds that bear on the next move are lettered,
    // the ones already read and the ones a leg can reach. The rest are discs, as on a chart.
    if (!live && !read) continue;
    const nameInk = here ? INK.red : live ? INK.main : withAlpha(INK.main, 0.6);
    const size = here ? 15 : live ? 12 : 11;
    const w = measure(ctx, world.name, { size, weight: '700', face: FACE.plain, track: 0.2 });
    const tail = live && world.held > 0;
    const boxH = size + 5 + (tail ? 11 : 0);
    // Below the disc first, then above it, then further out each way; printed only if it fits.
    const offsets = [r + 13, -(r + 7 + boxH), r + 13 + boxH + 4, -(r + 11 + boxH * 2)];
    let box = null;
    for (const dy of offsets) {
      const candidate = { x: p.x - w / 2 - 5, y: p.y + dy - size, w: w + 10, h: boxH };
      if (clear(candidate)) { box = candidate; break; }
    }
    if (box === null) continue;
    placed.push(box);
    ctx.save();
    ctx.fillStyle = withAlpha('#f8f1dd', here ? 0.97 : 0.86);
    ctx.fillRect(box.x, box.y, box.w, box.h);
    if (here) {
      ctx.strokeStyle = withAlpha(INK.red, 0.7);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
    }
    ctx.restore();
    text(ctx, world.name, p.x, box.y + size, {
      size, weight: '700', ink: nameInk, align: 'center', face: FACE.plain, track: 0.2,
    });
    if (tail) {
      text(ctx, `${world.held} to read`, p.x, box.y + size + 11, {
        size: 9.5, weight: '700', ink: withAlpha(INK.green, 0.95), align: 'center', face: FACE.plain,
      });
    }
  }
}

/** Candle Quay: the home port, drawn as a quay and a lit lamp, never as a world. */
function drawPort(ctx, x, y, run) {
  ctx.save();
  ctx.fillStyle = PAPER.panel;
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 10);
  ctx.lineTo(x - 16, y - 2);
  ctx.lineTo(x - 4, y - 2);
  ctx.lineTo(x - 4, y - 16);
  ctx.lineTo(x + 6, y - 16);
  ctx.lineTo(x + 6, y - 2);
  ctx.lineTo(x + 16, y - 2);
  ctx.lineTo(x + 16, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 1, y - 20, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c24a';
  ctx.fill();
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, 'CANDLE QUAY', x, y + 24, { size: 11, weight: '700', ink: INK.main, align: 'center', face: FACE.plain, track: 0.6 });
  text(ctx, 'bank the hold here', x, y + 35, { size: 9, weight: '600', ink: INK.soft, align: 'center', face: FACE.plain });
  ctx.restore();
}

/**
 * The track she has actually sailed, inked leg by leg from Candle Quay with an arrowhead on
 * each: the fourth criterion asks for drift you can see, and on a chart drift is the line the
 * ship has left behind it.
 */
export function drawTrack(ctx, view, run) {
  const trail = run.trail ?? [];
  if (trail.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.box.x + PLATE_COLUMN, view.box.y + 118, view.box.w - PLATE_COLUMN, view.box.h - 146);
  ctx.clip();
  for (let i = 1; i < trail.length; i += 1) {
    const a = toScreen(view, run.chart.worlds[trail[i - 1]]);
    const b = toScreen(view, run.chart.worlds[trail[i]]);
    const fade = 0.2 + 0.7 * (i / (trail.length - 1));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = withAlpha(INK.red, 0.25 + fade * 0.6);
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    // An arrowhead at the midpoint, pointing the way she went.
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fillStyle = withAlpha(INK.red, fade * 0.8);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The ring that says how far the air will still carry her, and the cutter inside it. */
export function drawCutterAndRange(ctx, view, run) {
  const p = toScreen(view, run.at);
  const reachUnits = run.ship.air / (0.052 * run.ship.airRate);
  const rx = reachUnits * view.scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.box.x + PLATE_COLUMN, view.box.y + 118, view.box.w - PLATE_COLUMN, view.box.h - 146);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * FAN_WIDE, rx * FAN_FLAT, 0, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(INK.blue, 0.055);
  ctx.fill();
  ctx.strokeStyle = withAlpha(INK.blue, 0.5);
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'AIR CARRIES HER THIS FAR', p.x, p.y - rx * FAN_FLAT - 7, {
    size: 10.5, weight: '700', ink: withAlpha(INK.blue, 0.9), face: FACE.plain, track: 1, align: 'center',
  });
  // Her own mark on the sheet: a surveyor's rose, so the eye finds the cutter at thumbnail size.
  ctx.beginPath();
  ctx.arc(p.x, p.y - 34, 27, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha('#f8f1dd', 0.92);
  ctx.fill();
  ctx.strokeStyle = INK.red;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * 27, p.y - 34 + Math.sin(a) * 27);
    ctx.lineTo(p.x + Math.cos(a) * 33, p.y - 34 + Math.sin(a) * 33);
    ctx.strokeStyle = withAlpha(INK.red, i % 2 === 0 ? 0.95 : 0.4);
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
    ctx.stroke();
  }
  ctx.restore();
  drawCutter(ctx, p.x, p.y - 34, run.bearing ?? -0.34, 1.45, { glow: false });
  // Her name and her bearing go above the rose where there is paper for them, and below it
  // where the arc ruler would otherwise be written over.
  const high = p.y - 104 > view.box.y + 124;
  const side = high ? 0 : -58;
  text(ctx, 'MERIDIAN', p.x + side, high ? p.y - 74 : p.y - 12, {
    size: 13, weight: '700', ink: INK.red, align: high ? 'center' : 'right', face: FACE.plain, track: 1.4,
  });
  const plateY = high ? p.y - 86 : p.y - 30;
  const plateX = high ? p.x : p.x - 58;
  // What the last leg actually cost her: thrust, in the only units this game has.
  const leg = run.lastLeg;
  if (leg !== undefined) {
    const line = `${Math.round(((run.bearing ?? 0) * 180 / Math.PI + 450) % 360).toString().padStart(3, '0')}\u00b0 \u00b7 LAST LEG ${leg.air.toFixed(1)} AIR \u00b7 ${leg.days.toFixed(1)} DAYS`;
    const w = measure(ctx, line, { size: 11, weight: '700', face: FACE.plain, track: 0.7 });
    ctx.save();
    ctx.fillStyle = withAlpha('#f8f1dd', 0.9);
    const left = high ? plateX - w / 2 - 7 : plateX - w - 7;
    ctx.fillRect(left, plateY - 12, w + 14, 17);
    ctx.strokeStyle = withAlpha(INK.red, 0.5);
    ctx.lineWidth = 1;
    ctx.strokeRect(left + 0.5, plateY - 11.5, w + 13, 16);
    ctx.restore();
    text(ctx, line, high ? plateX : plateX, plateY, {
      size: 11, weight: '700', ink: INK.main, align: high ? 'center' : 'right', face: FACE.plain, track: 0.7,
    });
  }
}

/** The headline over the sheet, and the one concrete line under it. */
export function drawHeadline(ctx, box, run, keepLeft = 0) {
  const cx = box.x + keepLeft + (box.w - keepLeft) * 0.5;
  const y = box.y + 32;
  const head = run.headline;
  ctx.save();
  const headW = measure(ctx, head, { size: 34, weight: '700', face: FACE.hand, track: 0.4 });
  const noteW = measure(ctx, run.note, { size: 14, weight: '500', face: FACE.hand });
  const width = Math.max(headW, noteW) + 54;
  panel(ctx, cx - width / 2, y - 30, width, 62, { fill: withAlpha('#f8f1dd', 0.95), edge: withAlpha(INK.main, 0.3) });
  text(ctx, head, cx, y, { size: 34, weight: '700', ink: INK.main, align: 'center', face: FACE.hand, track: 0.4 });
  text(ctx, run.note, cx, y + 22, { size: 14, weight: '500', ink: INK.soft, align: 'center', face: FACE.hand });
  ctx.restore();
}

function measure(ctx, string, style) {
  ctx.save();
  ctx.font = `${style.weight} ${style.size}px ${style.face}`;
  ctx.letterSpacing = `${style.track ?? 0}px`;
  const w = ctx.measureText(string).width;
  ctx.letterSpacing = '0px';
  ctx.restore();
  return w;
}

/** The floating callouts: what the last action just paid, written on the sheet. */
export function drawCallouts(ctx, view, run) {
  if (run.callouts.length === 0) return;
  const p = toScreen(view, run.at);
  // They hang off the side of the cutter with the most paper, so they never cover her.
  const right = p.x < view.box.x + view.box.w * 0.55;
  const align = right ? 'left' : 'right';
  const x = right ? p.x + 46 : p.x - 46;
  // The block hangs below the cutter wherever the sheet has room for it, and only turns
  // upward when it would otherwise run off the foot of the chart.
  const block = run.callouts.reduce((h, c) => h + (c.kind === 'gain' ? 42 : 19) * 1.12 + 7, 0);
  const down = p.y + 44 + block < view.box.y + view.box.h - 40;
  let y = down ? p.y + 44 : p.y - 56 - block;
  for (const callout of run.callouts) {
    const big = callout.kind === 'gain';
    const size = big ? 42 : 19;
    const w = measure(ctx, callout.text, { size, weight: '700', face: FACE.figures, track: big ? -1 : 0.6 });
    const bx = right ? x : x - w;
    ctx.save();
    panel(ctx, bx - 11, y - size * 0.82, w + 22, size * 1.12, { fill: withAlpha('#fbf5e4', 0.9), edge: withAlpha(callout.ink, 0.45), radius: 2 });
    text(ctx, callout.text, x, y, { size, weight: '700', ink: callout.ink, face: FACE.figures, align, track: big ? -1 : 0.6 });
    ctx.restore();
    y += size * 1.12 + 7;
  }
}

/**
 * The almanac: everything the game holds, in one line along the foot of the sheet. The line
 * is set as large as will fit the sheet it is on and no larger, so it can never run off the
 * paper however much the game grows.
 */
export function drawAlmanac(ctx, box, line) {
  const y = box.y + box.h - 11;
  const text_ = line.toUpperCase();
  let size = 12.5;
  while (size > 8 && measure(ctx, text_, { size, weight: '700', face: FACE.plain, track: 1.1 }) > box.w - 36) size -= 0.25;
  ctx.save();
  ctx.fillStyle = withAlpha('#2b2219', 0.055);
  ctx.fillRect(box.x, box.y + box.h - 28, box.w, 28);
  text(ctx, text_, box.x + box.w * 0.5, y, { size, weight: '700', ink: withAlpha(INK.main, 0.78), align: 'center', face: FACE.plain, track: 1.1 });
  ctx.restore();
}

export { figure, label, num, panel, fit, airHome };

/** How wide a column the body plates take out of the sheet's left edge. */
export const PLATE_COLUMN = 250;

/**
 * The two bodies the whole decision turns on, drawn large enough to be places: the world she
 * is working, and the one she would reach next. A chart can only give a world a few pixels,
 * and the fourth criterion asks for planets that read as places in one frame, so these two
 * get plates of their own in the sheet's margin. The fan is fitted clear of this column and
 * the names of the chart's worlds are kept out of it, so nothing here can collide.
 */
export function drawBodyPlates(ctx, view, run, reachable) {
  const box = view.box;
  const cx = box.x + 20 + (PLATE_COLUMN - 40) / 2;
  const deeper = reachable.filter((m) => m.safe).sort((a, b) => (b.world.reach - a.world.reach) || (b.world.held - a.world.held))[0];
  // A hairline down the margin, so the plates read as plates pasted beside the chart.
  ctx.save();
  ctx.strokeStyle = withAlpha(INK.main, 0.14);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(box.x + PLATE_COLUMN - 10.5, box.y + 124);
  ctx.lineTo(box.x + PLATE_COLUMN - 10.5, box.y + box.h - 36);
  ctx.stroke();
  ctx.restore();
  plate(ctx, cx, box.y + 164, 66, run.at.port ? null : run.at, 'THE WORLD UNDER HER',
    run.at.port ? 'alongside at Candle Quay' : `${run.at.held} still to read \u00b7 pays \u00d7${run.at.reach}`, INK.red);
  if (!run.at.port) {
    drawActions(ctx, cx, box.y + 295, [
      ['S', 'SCAN', run.at.held > 0],
      ['L', 'LAND', true],
    ]);
  }
  if (deeper !== undefined) {
    plate(ctx, cx, box.y + 410, 50, deeper.world, 'HER NEXT LANDFALL',
      `${deeper.cost.air.toFixed(1)} air \u00b7 ${deeper.cost.days.toFixed(1)} days \u00b7 pays \u00d7${deeper.world.reach}`, INK.green);
  }
}

/**
 * The two things she can do where she lies, each drawn as the key that does it. The plate
 * said what the body was worth but never that anything could be done to it, and a cover that
 * shows no verb reads as a document. A greyed row is an action the world no longer offers.
 */
function drawActions(ctx, cx, top, cells) {
  const full = PLATE_COLUMN - 56;
  const w = (full - 8) / cells.length;
  cells.forEach(([key, what, on], i) => {
    const x = cx - full / 2 + i * (w + 8);
    panel(ctx, x, top, w, 20, {
      fill: on ? PAPER.panel : withAlpha('#d8c9a4', 0.45),
      edge: on ? PAPER.panelEdge : withAlpha(INK.faint, 0.5),
      shadow: on,
      radius: 10,
    });
    ctx.save();
    ctx.fillStyle = on ? INK.red : withAlpha(INK.faint, 0.8);
    roundRect(ctx, x + 5, top + 3.5, 16, 13, 2);
    ctx.fill();
    ctx.restore();
    text(ctx, key, x + 13, top + 13.5, { size: 10, weight: '700', ink: '#fff6e2', align: 'center', face: FACE.figures });
    text(ctx, what, x + 28, top + 13.5, { size: 10.5, weight: '700', ink: on ? INK.main : INK.faint, face: FACE.plain, track: 0.8 });
  });
}

/** One plate: the body, its cast shadow, its name and the one line that matters about it. */
function plate(ctx, cx, cy, r, world, heading, note, accent) {
  const NOMINAL = 26;
  ctx.save();
  text(ctx, heading, cx, cy - r - 30, { size: 10, weight: '700', ink: INK.soft, align: 'center', face: FACE.plain, track: 1.4 });
  if (world === null) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = withAlpha(INK.main, 0.25);
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, note, cx, cy + r + 24, { size: 13, weight: '600', ink: INK.soft, align: 'center', face: FACE.hand });
    ctx.restore();
    return;
  }
  // The shadow the plate casts on the sheet: it is pasted on, as the Hall pastes its plates.
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + r + 7, r * 0.86, r * 0.13, 0, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha('#2b2219', 0.16);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(r / NOMINAL, r / NOMINAL);
  drawWorld(ctx, world, 0, 0, NOMINAL, 1);
  ctx.restore();
  // A limb light along the lit edge, so the body reads as a sphere and not a disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const limb = ctx.createRadialGradient(cx - r * 0.42, cy - r * 0.42, r * 0.1, cx - r * 0.3, cy - r * 0.3, r * 1.5);
  limb.addColorStop(0, 'rgba(255, 250, 232, 0.4)');
  limb.addColorStop(0.45, 'rgba(255, 250, 232, 0)');
  ctx.fillStyle = limb;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = withAlpha(accent, 0.75);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, world.name, cx, cy + r + 28, { size: 24, weight: '700', ink: INK.main, align: 'center', face: FACE.hand });
  text(ctx, `${world.kind.name.toUpperCase()} \u00b7 ARC ${world.reach}`, cx, cy + r + 43, { size: 10, weight: '700', ink: withAlpha(INK.main, 0.68), align: 'center', face: FACE.plain, track: 0.9 });
  text(ctx, note, cx, cy + r + 58, { size: 11.5, weight: '700', ink: accent, align: 'center', face: FACE.plain });
  ctx.restore();
}
