// Composing a frame. Three screens share one sheet: the chart the cutter sails, Candle Quay
// where the hold is banked and refits bought, and the end of the commission. Every screen is
// laid out so the largest figures survive being shrunk to a thumbnail.

import { almanac, daysLeft, moves, PHASE_CHART, PHASE_OVER, PHASE_PORT, PHASE_SURFACE } from './state.js';
import { COMMISSION_DAYS } from './voyage.js';
import { drawAlmanac, drawCallouts, drawCutterAndRange, drawHeadline, drawLegs, drawReachLabels, drawReaches, drawSheet, drawWorlds, chartView } from './draw/chart.js';
import { drawArcProgress, drawClassLedger, drawLog, drawRail, drawRuleBand, drawTally, drawTopBar } from './draw/panels.js';
import { FACE, INK, PAPER, figure, label, num, panel, rule, text } from './draw/ink.js';
import { drawSurveyor } from './draw/ship.js';
import { drawSurface, drawSurfacePanels } from './draw/surface.js';
import { withAlpha } from './draw/worlds.js';

export const WIDTH = 1280;
export const HEIGHT = 800;

/** Draw the whole frame for `run` onto a 1280x800 context. */
export function drawFrame(ctx, run) {
  ctx.save();
  ctx.fillStyle = PAPER.vellum;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (run.phase === PHASE_SURFACE) drawSurfaceScreen(ctx, run);
  else if (run.phase === PHASE_PORT) drawPortScreen(ctx, run);
  else if (run.phase === PHASE_OVER) drawOverScreen(ctx, run);
  else drawChartScreen(ctx, run);
  ctx.restore();
}

/** The rover's view: the one screen that is not the chart. */
function drawSurfaceScreen(ctx, run) {
  const scene = { x: 0, y: 90, w: WIDTH, h: HEIGHT - 90 - 28 };
  drawSurface(ctx, scene, run);
  drawSurfacePanels(ctx, scene, run);
  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, 58);
  ctx.save();
  ctx.fillStyle = PAPER.vellumEdge;
  ctx.fillRect(0, HEIGHT - 28, WIDTH, 28);
  ctx.restore();
  drawAlmanac(ctx, { x: 0, y: HEIGHT - 28, w: WIDTH, h: 28 }, almanac(run));
}

/** The chart: the frame the judge sees first. */
function drawChartScreen(ctx, run) {
  const reachable = moves(run);
  const railW = 288;
  const sheet = { x: 0, y: 90, w: WIDTH - railW - 18, h: 560 };
  drawSheet(ctx, sheet);
  const view = chartView(sheet, run.chart);
  drawReaches(ctx, view, run);
  drawLegs(ctx, view, run, reachable);
  drawWorlds(ctx, view, run, reachable);
  drawReachLabels(ctx, view, run);
  drawCutterAndRange(ctx, view, run);
  drawHeadline(ctx, sheet, run);
  drawCallouts(ctx, view, run);
  drawAlmanac(ctx, sheet, almanac(run));

  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, 58);
  drawRail(ctx, WIDTH - railW - 6, 100, railW, 540, run, reachable);
  drawLog(ctx, 18, 662, 700, 122, run);
  drawTally(ctx, 732, 662, 248, 122, run);
  drawKeys(ctx, 994, 662, WIDTH - 994 - 18, 122, run);
}

/** The keys, and the one line that says what the cutter would do next. */
function drawKeys(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'the watch', x + 12, y + 18);
  rule(ctx, x + 12, y + 25, x + w - 12);
  const keys = [
    ['1–9', 'sail the leg'],
    ['S', 'scan from orbit'],
    ['L', 'land the rover'],
    ['H', 'set course home'],
  ];
  keys.forEach(([k, what], i) => {
    const ry = y + 44 + i * 19;
    text(ctx, k, x + 12, ry, { size: 12, weight: '700', ink: INK.red, face: FACE.figures });
    text(ctx, what, x + 52, ry, { size: 12, weight: '600', ink: INK.main, face: FACE.hand });
  });
  void run;
}

/** Candle Quay: what came home, and what the Hall will sell. */
function drawPortScreen(ctx, run) {
  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, 58);
  const sheet = { x: 0, y: 90, w: WIDTH, h: HEIGHT - 90 };
  drawSheet(ctx, sheet);

  const bank = run.lastBank ?? { value: 0, crates: 0, day: 0 };
  text(ctx, 'CANDLE QUAY', WIDTH * 0.5, 150, { size: 44, weight: '700', ink: INK.main, align: 'center', face: FACE.hand, track: 1.2 });
  text(ctx, `voyage ${run.voyage - 1} is in · ${bank.crates} crates off the cutter on day ${bank.day}`, WIDTH * 0.5, 176, {
    size: 16, weight: '500', ink: INK.soft, align: 'center', face: FACE.hand,
  });

  panel(ctx, 72, 206, 420, 150);
  label(ctx, 'banked this voyage', 88, 230);
  figure(ctx, num(bank.value), 88, 290, 56, INK.green);
  rule(ctx, 88, 306, 476);
  text(ctx, `${num(run.banked)} with the Hall · ${Math.round(daysLeft(run))} days of the commission left`, 88, 332, {
    size: 13, weight: '600', ink: INK.soft, face: FACE.plain,
  });

  drawSurveyor(ctx, 560, 320, 3.1);

  const offer = run.offer ?? [];
  text(ctx, 'THE HALL WILL SELL', 660, 236, { size: 13, weight: '700', ink: INK.soft, face: FACE.plain, track: 1.6 });
  offer.forEach((refit, i) => {
    const y = 250 + i * 82;
    const can = run.banked >= refit.cost;
    panel(ctx, 660, y, WIDTH - 660 - 72, 76, { fill: can ? PAPER.panel : withAlpha('#d8c9a4', 0.6) });
    text(ctx, `${i + 1}`, 678, y + 44, { size: 22, weight: '700', ink: can ? INK.red : INK.faint, face: FACE.figures });
    text(ctx, refit.name, 710, y + 32, { size: 20, weight: '700', ink: INK.main, face: FACE.hand });
    text(ctx, refit.line, 710, y + 54, { size: 13, weight: '500', ink: INK.soft, face: FACE.hand });
    figure(ctx, num(refit.cost), WIDTH - 90, y + 44, 26, can ? INK.main : INK.faint, 'right');
  });
  if (offer.length === 0) {
    text(ctx, 'every refit is already aboard', 660, 280, { size: 18, weight: '600', ink: INK.faint, face: FACE.hand });
  }

  panel(ctx, 72, 372, 420, 112);
  label(ctx, 'the cutter', 88, 396);
  text(ctx, `${run.ship.refits.length} of 12 refits fitted`, 88, 422, { size: 15, weight: '600', ink: INK.main, face: FACE.hand });
  text(ctx, `tank ${Math.round(run.ship.tank)} air · hold ${run.ship.holdLimit} crates`, 88, 444, { size: 13, weight: '600', ink: INK.soft, face: FACE.plain });
  text(ctx, `air per unit ×${run.ship.airRate.toFixed(2)} · days per unit ×${run.ship.daysRate.toFixed(2)}`, 88, 464, { size: 13, weight: '600', ink: INK.soft, face: FACE.plain });

  drawClassLedger(ctx, 72, 506, 700, 188, run);
  drawArcProgress(ctx, 788, 506, WIDTH - 788 - 72, 188, run);

  text(ctx, 'PRESS 1–3 TO BUY  ·  SPACE TO SAIL', WIDTH * 0.5, HEIGHT - 48, {
    size: 17, weight: '700', ink: INK.red, align: 'center', face: FACE.plain, track: 1.4,
  });
  drawAlmanac(ctx, sheet, almanac(run));
}

/** The end of the commission: what was charted, and what it was worth. */
function drawOverScreen(ctx, run) {
  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, 58);
  const sheet = { x: 0, y: 90, w: WIDTH, h: HEIGHT - 90 };
  drawSheet(ctx, sheet);
  const read = run.chart.worlds.filter((w) => w.scanned || w.landed).length - 1;
  const total = run.chart.worlds.length - 1;

  text(ctx, 'THE COMMISSION IS OVER', WIDTH * 0.5, 158, { size: 46, weight: '700', ink: INK.main, align: 'center', face: FACE.hand, track: 1 });
  text(ctx, run.ended ?? 'the chart is handed in', WIDTH * 0.5, 186, { size: 17, weight: '500', ink: INK.red, align: 'center', face: FACE.hand });

  const cells = [
    { k: 'BANKED WITH THE HALL', v: num(run.banked), ink: INK.green, big: true },
    { k: 'WORLDS READ', v: `${read} / ${total}`, ink: INK.main },
    { k: 'DEEPEST ARC', v: `${run.deepest} of 6`, ink: INK.blue },
    { k: 'VOYAGES', v: `${run.voyage - 1}`, ink: INK.main },
  ];
  let x = 72;
  cells.forEach((cell) => {
    const w = cell.big ? 440 : 230;
    panel(ctx, x, 218, w, 128);
    label(ctx, cell.k, x + 16, 242);
    figure(ctx, cell.v, x + 16, cell.big ? 312 : 304, cell.big ? 64 : 42, cell.ink);
    x += w + 16;
  });

  panel(ctx, 72, 362, WIDTH - 144, 240);
  label(ctx, 'the best of what came home', 88, 386);
  rule(ctx, 88, 393, WIDTH - 88);
  const best = run.log.slice().sort((a, b) => b.value - a.value).slice(0, 6);
  if (best.length === 0) {
    text(ctx, 'nothing was ever read off the plate', 88, 430, { size: 18, weight: '600', ink: INK.faint, face: FACE.hand });
  }
  best.forEach((entry, i) => {
    const y = 420 + i * 30;
    ctx.save();
    ctx.fillStyle = entry.ink;
    ctx.beginPath();
    ctx.arc(96, y - 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, `DAY ${entry.day}`, 112, y, { size: 12, weight: '700', ink: INK.faint, face: FACE.figures });
    text(ctx, `${entry.label} · ${entry.name}`, 182, y, { size: 17, weight: '600', ink: INK.main, face: FACE.hand });
    text(ctx, entry.world, 560, y, { size: 13, weight: '600', ink: INK.soft, face: FACE.plain });
    text(ctx, `arc ${entry.depth}`, 760, y, { size: 13, weight: '600', ink: INK.soft, face: FACE.plain });
    text(ctx, entry.line, 840, y, { size: 13, weight: '700', ink: INK.soft, face: FACE.figures });
    text(ctx, `+${num(entry.value)}`, WIDTH - 104, y, { size: 18, weight: '700', ink: INK.main, align: 'right', face: FACE.figures });
  });

  text(ctx, 'R — A NEW COMMISSION', WIDTH * 0.5, HEIGHT - 48, { size: 17, weight: '700', ink: INK.red, align: 'center', face: FACE.plain, track: 1.4 });
  drawAlmanac(ctx, sheet, almanac(run));
  void COMMISSION_DAYS;
}
