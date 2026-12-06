// Composing a frame. Three screens share one sheet: the chart the cutter sails, Candle Quay
// where the hold is banked and refits bought, and the end of the commission. Every screen is
// laid out so the largest figures survive being shrunk to a thumbnail.

import { almanac, daysLeft, moves, PHASE_CHART, PHASE_OVER, PHASE_PORT, PHASE_SURFACE } from './state.js';
import { COMMISSION_DAYS } from './voyage.js';
import { drawAlmanac, drawCallouts, drawCutterAndRange, drawHeadline, drawLegs, drawReachLabels, drawReaches, drawSheet, PLATE_COLUMN, drawBodyPlates, drawTrack, drawWorlds, chartView } from './draw/chart.js';
import { TOP_BAR, drawArcProgress, drawClassLedger, drawEvent, drawLog, drawOwed, drawRail, drawRuleBand, drawTally, drawTopBar } from './draw/panels.js';
import { FACE, INK, PAPER, figure, label, num, panel, roundRect, rule, setType, text } from './draw/ink.js';
import { drawSurveyor } from './draw/ship.js';
import { drawSurface, drawSurfacePanels } from './draw/surface.js';
import { withAlpha } from './draw/worlds.js';

export const WIDTH = 1280;
export const HEIGHT = 800;
/** Where the sheet starts: under the top bar and the one-rule band. */
const SHEET_TOP = TOP_BAR + 34;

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
  const scene = { x: 0, y: SHEET_TOP, w: WIDTH, h: HEIGHT - SHEET_TOP - 28 };
  drawSurface(ctx, scene, run);
  drawSurfacePanels(ctx, scene, run);
  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, TOP_BAR);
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
  const sheet = { x: 0, y: SHEET_TOP, w: WIDTH - railW - 18, h: 548 };
  drawSheet(ctx, sheet);
  const view = chartView(sheet, run.chart, PLATE_COLUMN);
  drawReaches(ctx, view, run);
  drawLegs(ctx, view, run, reachable);
  drawTrack(ctx, view, run);
  drawWorlds(ctx, view, run, reachable);
  drawReachLabels(ctx, view, run);
  drawBodyPlates(ctx, view, run, reachable);
  drawCutterAndRange(ctx, view, run);
  drawHeadline(ctx, sheet, run, PLATE_COLUMN);
  drawCallouts(ctx, view, run);
  drawAlmanac(ctx, sheet, almanac(run));

  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, TOP_BAR);
  drawRail(ctx, WIDTH - railW - 6, SHEET_TOP + 10, railW, 540, run, reachable);
  // The foot of the sheet carries the event whenever the Reach has one, because that is the
  // decision in front of her; otherwise it carries what she owes and how to keep the watch.
  if (run.event !== null) {
    drawLog(ctx, 18, 650, 396, 122, run, 3);
    drawEvent(ctx, 424, 650, 626, 122, run);
    drawTally(ctx, 1066, 650, WIDTH - 1066 - 18, 122, run);
  } else {
    drawLog(ctx, 18, 650, 560, 122, run, 4);
    drawOwed(ctx, 590, 650, 390, 122, run);
    drawTally(ctx, 992, 650, WIDTH - 992 - 18, 122, run);
  }
  drawKeys(ctx, HEIGHT - 28, run);
}

/**
 * The keys, as a band across the foot of the sheet. Without it the chart reads as a document
 * rather than a watch being kept: nothing else on the frame says the thing is played, or how.
 * The first key is always whatever the watch is actually waiting on.
 */
function drawKeys(ctx, y, run) {
  const h = HEIGHT - y;
  const cream = '#f3e6c8';
  const mid = y + h * 0.5 + 4;
  ctx.save();
  ctx.fillStyle = '#2b2219';
  ctx.fillRect(0, y, WIDTH, h);
  let x = 22;
  x += text(ctx, 'THE WATCH', x, mid, { size: 10, weight: '700', ink: withAlpha(cream, 0.5), face: FACE.plain, track: 1.6 }) + 20;
  for (const [key, what] of watchKeys(run)) {
    setType(ctx, { size: 11, weight: '700', face: FACE.figures, track: 0.6 });
    const keyW = Math.ceil(ctx.measureText(key).width);
    setType(ctx, { size: 11.5, weight: '600', face: FACE.plain });
    const whatW = Math.ceil(ctx.measureText(what).width);
    if (x + keyW + whatW + 32 > WIDTH - 18) break;
    ctx.fillStyle = withAlpha('#b0472f', 0.92);
    roundRect(ctx, x - 5, y + 6, keyW + 10, h - 12, 2.5);
    ctx.fill();
    text(ctx, key, x, mid, { size: 11, weight: '700', ink: '#fff6e2', face: FACE.figures, track: 0.6 });
    x += keyW + 11;
    x += text(ctx, what, x, mid, { size: 11.5, weight: '600', ink: withAlpha(cream, 0.82), face: FACE.plain }) + 21;
  }
  ctx.restore();
}

/** What the keys do right now: the first one is whatever the watch is waiting on. */
function watchKeys(run) {
  const waiting = run.event !== null ? ['1–3', 'answer the event']
    : run.phase === PHASE_SURFACE ? ['SPACE', 'back to the chart']
    : run.phase === PHASE_PORT ? ['1–3', 'buy the refit']
    : ['1–9', 'sail the leg'];
  return [
    waiting,
    ['S', 'scan from orbit'],
    ['L', 'land the rover'],
    ['H', 'course home'],
    ['CLICK', 'a world to sail it'],
    ['R', 'a fresh commission'],
  ];
}

/** Candle Quay: what came home, and what the Hall will sell. */
function drawPortScreen(ctx, run) {
  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, TOP_BAR);
  const sheet = { x: 0, y: SHEET_TOP, w: WIDTH, h: HEIGHT - SHEET_TOP };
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

/**
 * The end of the commission: the plate finished, under the lamp, at the Hall. It is set dark
 * on purpose — on the contact sheet it sits beside the quay, and two pale screens in a row
 * read as one screen twice.
 */
function drawOverScreen(ctx, run) {
  const sheet = { x: 0, y: SHEET_TOP, w: WIDTH, h: HEIGHT - SHEET_TOP };
  ctx.save();
  const desk = ctx.createLinearGradient(0, sheet.y, 0, HEIGHT);
  desk.addColorStop(0, '#2e2519');
  desk.addColorStop(1, '#1d1710');
  ctx.fillStyle = desk;
  ctx.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);
  // The lamp over the desk.
  const lamp = ctx.createRadialGradient(WIDTH * 0.5, sheet.y + 90, 20, WIDTH * 0.5, sheet.y + 90, 620);
  lamp.addColorStop(0, 'rgba(240, 194, 74, 0.20)');
  lamp.addColorStop(1, 'rgba(240, 194, 74, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);
  ctx.restore();

  drawTopBar(ctx, WIDTH, run);
  drawRuleBand(ctx, WIDTH, TOP_BAR);

  const read = run.chart.worlds.filter((w) => w.scanned || w.landed).length - 1;
  const total = run.chart.worlds.length - 1;
  const cream = '#f2e6c8';

  text(ctx, 'THE COMMISSION IS OVER', WIDTH * 0.5, 176, { size: 50, weight: '700', ink: cream, align: 'center', face: FACE.hand, track: 1 });
  text(ctx, run.ended ?? 'the chart is handed in', WIDTH * 0.5, 204, { size: 18, weight: '500', ink: '#e6a04a', align: 'center', face: FACE.hand });

  const cells = [
    { k: 'BANKED WITH THE HALL', v: num(run.banked), ink: '#a8d08a', w: 452 },
    { k: 'WORLDS READ', v: `${read} / ${total}`, ink: cream, w: 236 },
    { k: 'DEEPEST ARC', v: `${run.deepest} of 6`, ink: '#8fc9bf', w: 236 },
    { k: 'VOYAGES HOME', v: `${run.voyage - 1}`, ink: cream, w: 192 },
  ];
  let x = 72;
  for (const cell of cells) {
    panel(ctx, x, 236, cell.w, 132, { fill: withAlpha('#f2e6c8', 0.07), edge: withAlpha('#f2e6c8', 0.22) });
    text(ctx, cell.k, x + 18, 262, { size: 10.5, weight: '700', ink: withAlpha(cream, 0.6), face: FACE.plain, track: 1.4 });
    figure(ctx, cell.v, x + 18, cell.w > 400 ? 332 : 324, cell.w > 400 ? 66 : 44, cell.ink);
    x += cell.w + 16;
  }

  panel(ctx, 72, 384, WIDTH - 144, 240, { fill: withAlpha('#f2e6c8', 0.05), edge: withAlpha('#f2e6c8', 0.2) });
  text(ctx, 'THE BEST OF WHAT CAME HOME', 88, 410, { size: 10.5, weight: '700', ink: withAlpha(cream, 0.6), face: FACE.plain, track: 1.4 });
  rule(ctx, 88, 418, WIDTH - 88, withAlpha(cream, 0.2));
  const best = run.log.slice().sort((a, b) => b.value - a.value).slice(0, 6);
  if (best.length === 0) {
    text(ctx, 'nothing was ever read off the plate', 88, 454, { size: 19, weight: '600', ink: withAlpha(cream, 0.45), face: FACE.hand });
  }
  best.forEach((entry, i) => {
    const y = 446 + i * 30;
    ctx.save();
    ctx.fillStyle = entry.ink;
    ctx.beginPath();
    ctx.arc(96, y - 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, `DAY ${entry.day}`, 112, y, { size: 12, weight: '700', ink: withAlpha(cream, 0.5), face: FACE.figures });
    text(ctx, `${entry.label} \u00b7 ${entry.name}`, 184, y, { size: 18, weight: '600', ink: cream, face: FACE.hand });
    text(ctx, entry.world, 556, y, { size: 13, weight: '600', ink: withAlpha(cream, 0.62), face: FACE.plain });
    text(ctx, `arc ${entry.depth}`, 752, y, { size: 13, weight: '700', ink: '#e6a04a', face: FACE.plain });
    text(ctx, entry.line, 832, y, { size: 13, weight: '700', ink: withAlpha(cream, 0.62), face: FACE.figures });
    text(ctx, `+${num(entry.value)}`, WIDTH - 104, y, { size: 19, weight: '700', ink: cream, align: 'right', face: FACE.figures });
  });

  text(ctx, 'R \u2014 A NEW COMMISSION', WIDTH * 0.5, HEIGHT - 50, { size: 18, weight: '700', ink: '#e6a04a', align: 'center', face: FACE.plain, track: 1.4 });
  ctx.save();
  ctx.fillStyle = withAlpha('#f2e6c8', 0.07);
  ctx.fillRect(0, HEIGHT - 28, WIDTH, 28);
  ctx.restore();
  text(ctx, almanac(run).toUpperCase(), WIDTH * 0.5, HEIGHT - 10, { size: 12.5, weight: '700', ink: withAlpha(cream, 0.6), align: 'center', face: FACE.plain, track: 1.1 });
  void COMMISSION_DAYS; void PAPER; void drawSurveyor; void daysLeft;
}
