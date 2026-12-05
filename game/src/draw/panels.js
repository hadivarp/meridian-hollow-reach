// The instrument panels down the right of the sheet and along its foot. Each one carries a
// small-caps header and exactly one figure set large enough to read when the sheet is
// shrunk to a thumbnail: a panel that cannot say its piece at that size is not drawn at all.

import { FINDING_CLASSES } from '../findings.js';
import { chainMultiplier } from '../ledger.js';
import { COMMISSION_DAYS, daysLeft, homeDistance } from '../state.js';
import { airHome } from '../voyage.js';
import { FACE, INK, PAPER, fit, figure, label, num, panel, rule, text } from './ink.js';
import { withAlpha } from './worlds.js';

/** The top bar: the ship, the commission, and the four figures that decide every move. */
export function drawTopBar(ctx, w, run) {
  ctx.save();
  ctx.fillStyle = '#2b2219';
  ctx.fillRect(0, 0, w, 58);
  text(ctx, 'MERIDIAN', 22, 38, { size: 27, weight: '700', ink: '#f2e6c8', face: FACE.hand, track: 1.6 });
  text(ctx, 'A SURVEY OF THE HOLLOW REACH', 212, 26, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.62), face: FACE.plain, track: 1.6 });
  text(ctx, 'for the Cartographers’ Hall · Surveyor Ines Calder', 182, 42, { size: 11.5, weight: '500', ink: withAlpha('#f2e6c8', 0.75), face: FACE.hand });

  const cells = [
    { k: 'DAY', v: `${Math.round(run.day)}`, of: `/ ${COMMISSION_DAYS}`, ink: daysLeft(run) < 20 ? '#e6a04a' : '#f2e6c8' },
    { k: 'AIR', v: `${Math.round(run.ship.air)}`, of: `/ ${Math.round(run.ship.tank)}`, ink: run.ship.air < airHome(run.ship, homeDistance(run)) + 6 ? '#e07a56' : '#8fc9bf' },
    { k: 'HOLD', v: num(run.hold.reduce((s, e) => s + e.value, 0)), of: `${run.hold.length} crates`, ink: '#f0c24a' },
    { k: 'BANKED', v: num(run.banked), of: 'at the Hall', ink: '#a8d08a' },
  ];
  let x = w - 24;
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    const cell = cells[i];
    const vw = textWidth(ctx, cell.v, { size: 30, weight: '700', face: FACE.figures, track: -0.6 });
    text(ctx, cell.of, x, 44, { size: 10, weight: '600', ink: withAlpha('#f2e6c8', 0.5), align: 'right', face: FACE.plain });
    text(ctx, cell.v, x - textWidth(ctx, cell.of, { size: 10, weight: '600', face: FACE.plain }) - 7, 44, { size: 30, weight: '700', ink: cell.ink, align: 'right', face: FACE.figures, track: -0.6 });
    text(ctx, cell.k, x, 21, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.62), align: 'right', face: FACE.plain, track: 1.5 });
    x -= vw + textWidth(ctx, cell.of, { size: 10, weight: '600', face: FACE.plain }) + 46;
  }
  ctx.restore();
}

/** The one rule, in the band under the top bar: the whole game in a line. */
export function drawRuleBand(ctx, w, y) {
  ctx.save();
  ctx.fillStyle = '#b0472f';
  ctx.fillRect(0, y, w, 32);
  text(ctx, 'ONE RULE', 22, y + 21, { size: 10, weight: '700', ink: withAlpha('#ffffff', 0.72), face: FACE.plain, track: 1.6 });
  text(ctx, 'THE DEEPER THE FINDING, THE MORE IT PAYS — AND ONLY A CHART BROUGHT HOME PAYS AT ALL', w * 0.5, y + 21, {
    size: 15, weight: '700', ink: '#fff6e2', align: 'center', face: FACE.plain, track: 0.9,
  });
  ctx.restore();
}

/**
 * The right rail. Five panels, each with one large figure: where she lies, what the plate
 * last said with the arithmetic in full, the next arc out, the hazard that is biting, and
 * what has been fitted.
 */
export function drawRail(ctx, x, y, w, h, run, reachable) {
  const gap = 9;
  let top = y;
  const heights = [96, 112, 104, 74, 72];
  const total = heights.reduce((s, n) => s + n, 0) + gap * (heights.length - 1);
  const squeeze = Math.min(1, h / total);
  const H = heights.map((n) => n * squeeze);

  top = drawWhereSheLies(ctx, x, top, w, H[0], run) + gap;
  top = drawPlate(ctx, x, top, w, H[1], run) + gap;
  top = drawNextArc(ctx, x, top, w, H[2], run, reachable) + gap;
  top = drawBiting(ctx, x, top, w, H[3], run) + gap;
  drawFitted(ctx, x, top, w, H[4], run);
}

function drawWhereSheLies(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'where she lies', x + 12, y + 18);
  const world = run.at;
  text(ctx, fit(ctx, world.port ? 'Candle Quay' : world.name, w - 24, { size: 21, weight: '700', face: FACE.hand }), x + 12, y + 42, {
    size: 21, weight: '700', ink: INK.main, face: FACE.hand,
  });
  text(ctx, world.port ? 'home port · arc 0' : `${world.kind.name} · arc ${world.reach}`, x + 12, y + 58, { size: 11.5, weight: '600', ink: INK.soft, face: FACE.plain });
  rule(ctx, x + 12, y + 66, x + w - 12);
  const home = Math.round(airHome(run.ship, homeDistance(run)));
  text(ctx, 'AIR TO GET HOME', x + 12, y + 82, { size: 10, weight: '700', ink: INK.soft, face: FACE.plain, track: 1.2 });
  figure(ctx, `${home}`, x + w - 12, y + 86, 24, run.ship.air < home + 6 ? INK.red : INK.blue, 'right');
  return y + h;
}

/** The arithmetic, in full, on the finding that paid last. This is the rule being computed. */
function drawPlate(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'what the plate said', x + 12, y + 18);
  const last = run.log[0];
  if (last === undefined) {
    text(ctx, 'nothing read yet', x + 12, y + 44, { size: 15, weight: '600', ink: INK.faint, face: FACE.hand });
    return y + h;
  }
  text(ctx, fit(ctx, `${last.label} · ${last.name}`, w - 24, { size: 14, weight: '700', face: FACE.plain }), x + 12, y + 37, {
    size: 14, weight: '700', ink: last.ink, face: FACE.plain,
  });
  figure(ctx, `+${num(last.value)}`, x + 12, y + 70, 30, INK.main);
  rule(ctx, x + 12, y + 79, x + w - 12);
  text(ctx, fit(ctx, last.line, w - 24, { size: 12, weight: '700', face: FACE.figures }), x + 12, y + 96, {
    size: 12, weight: '700', ink: INK.soft, face: FACE.figures,
  });
  return y + h;
}

/** What one more arc out would cost, and whether the air allows it. */
function drawNextArc(ctx, x, y, w, h, run, reachable) {
  panel(ctx, x, y, w, h);
  label(ctx, 'one more arc out', x + 12, y + 18);
  const deeper = reachable.filter((m) => m.world.reach > run.at.reach).sort((a, b) => b.margin - a.margin);
  if (deeper.length === 0) {
    text(ctx, 'the chart ends here', x + 12, y + 44, { size: 15, weight: '600', ink: INK.faint, face: FACE.hand });
    return y + h;
  }
  const best = deeper[0];
  text(ctx, fit(ctx, best.world.name, w - 24, { size: 17, weight: '700', face: FACE.hand }), x + 12, y + 40, { size: 17, weight: '700', ink: INK.main, face: FACE.hand });
  text(ctx, `${best.world.kind.name} · arc ${best.world.reach} · pays ×${best.world.reach}`, x + 12, y + 55, { size: 11, weight: '600', ink: INK.soft, face: FACE.plain });
  rule(ctx, x + 12, y + 63, x + w - 12);
  text(ctx, 'COSTS', x + 12, y + 79, { size: 10, weight: '700', ink: INK.soft, face: FACE.plain, track: 1.2 });
  text(ctx, `${best.cost.air.toFixed(1)} air · ${best.cost.days.toFixed(1)} days`, x + w - 12, y + 79, { size: 12.5, weight: '700', ink: INK.main, align: 'right', face: FACE.figures });
  text(ctx, best.safe ? 'AIR STILL BRINGS HER HOME' : 'SHE WOULD NOT GET BACK', x + 12, y + 95, {
    size: 11, weight: '700', ink: best.safe ? INK.green : INK.red, face: FACE.plain, track: 0.6,
  });
  return y + h;
}

function drawBiting(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'what bit last', x + 12, y + 18);
  const hazard = run.hazards[0];
  if (hazard === undefined) {
    text(ctx, 'the Reach has been kind', x + 12, y + 42, { size: 14, weight: '600', ink: INK.faint, face: FACE.hand });
    return y + h;
  }
  text(ctx, fit(ctx, hazard.name, w - 24, { size: 16, weight: '700', face: FACE.hand }), x + 12, y + 40, { size: 16, weight: '700', ink: INK.red, face: FACE.hand });
  text(ctx, fit(ctx, hazard.counter, w - 24, { size: 11, weight: '600', face: FACE.plain }), x + 12, y + 56, { size: 11, weight: '600', ink: INK.soft, face: FACE.plain });
  return y + h;
}

function drawFitted(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'fitted', x + 12, y + 18);
  figure(ctx, `${run.ship.refits.length}`, x + 12, y + 46, 22, INK.main);
  text(ctx, `of 12 refits`, x + 40, y + 46, { size: 11.5, weight: '600', ink: INK.soft, face: FACE.plain });
  text(ctx, `CHAIN ×${chainMultiplier(run.chain).toFixed(1)}`, x + w - 12, y + 46, { size: 15, weight: '700', ink: run.chain > 0 ? INK.sea : INK.faint, align: 'right', face: FACE.figures });
  return y + h;
}

/** The survey log along the foot: the last findings, newest first, each with its worth. */
export function drawLog(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'survey log', x + 12, y + 18);
  text(ctx, `${run.log.length} entries this commission`, x + w - 12, y + 18, { size: 10, weight: '600', ink: INK.faint, align: 'right', face: FACE.plain });
  rule(ctx, x + 12, y + 25, x + w - 12);
  const rows = Math.min(4, run.log.length);
  if (rows === 0) {
    text(ctx, 'the log is still blank', x + 12, y + 48, { size: 14, weight: '600', ink: INK.faint, face: FACE.hand });
    return;
  }
  for (let i = 0; i < rows; i += 1) {
    const entry = run.log[i];
    const ry = y + 44 + i * 19;
    ctx.save();
    ctx.fillStyle = entry.ink;
    ctx.beginPath();
    ctx.arc(x + 17, ry - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, `DAY ${entry.day}`, x + 28, ry, { size: 10.5, weight: '700', ink: INK.faint, face: FACE.figures });
    text(ctx, fit(ctx, `${entry.label} · ${entry.name}`, w - 210, { size: 13, weight: '600', face: FACE.hand }), x + 74, ry, {
      size: 13, weight: '600', ink: INK.main, face: FACE.hand,
    });
    text(ctx, `arc ${entry.depth}`, x + w - 92, ry, { size: 10.5, weight: '600', ink: INK.soft, align: 'right', face: FACE.plain });
    text(ctx, `+${num(entry.value)}`, x + w - 12, ry, { size: 14, weight: '700', ink: INK.main, align: 'right', face: FACE.figures });
  }
}

/** The tally block: the three figures that say how far this commission has got. */
export function drawTally(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h, { fill: '#2b2219', edge: '#2b2219' });
  const read = run.chart.worlds.filter((p) => p.scanned || p.landed).length - 1;
  const total = run.chart.worlds.length - 1;
  text(ctx, 'THE COMMISSION SO FAR', x + 16, y + 20, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.6), face: FACE.plain, track: 1.4 });
  figure(ctx, `${read} / ${total}`, x + 16, y + 52, 29, '#f2e6c8');
  text(ctx, 'WORLDS READ', x + 16, y + 68, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.55), face: FACE.plain, track: 1.2 });
  figure(ctx, `ARC ${run.deepest}`, x + w - 16, y + 52, 29, '#e6a04a', 'right');
  text(ctx, 'DEEPEST REACHED', x + w - 16, y + 68, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.55), align: 'right', face: FACE.plain, track: 1.2 });
}

function textWidth(ctx, string, style) {
  ctx.save();
  ctx.font = `${style.weight} ${style.size}px ${style.face}`;
  ctx.letterSpacing = `${style.track ?? 0}px`;
  const w = ctx.measureText(string).width;
  ctx.letterSpacing = '0px';
  ctx.restore();
  return w;
}

/**
 * The ledger of what the commission has found, class by class, with a bar for each: eight
 * colours that say at a glance what kind of survey this has been, and the only place the
 * whole finding table is shown at once.
 */
export function drawClassLedger(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'the hall\u2019s ledger \u00b7 what has been found', x + 16, y + 22);
  rule(ctx, x + 16, y + 30, x + w - 16);
  const counts = new Map(FINDING_CLASSES.map((c) => [c.id, { n: 0, value: 0 }]));
  for (const entry of run.log) {
    const row = counts.get(entry.cls);
    if (row !== undefined) { row.n += 1; row.value += entry.value; }
  }
  const most = Math.max(1, ...[...counts.values()].map((r) => r.n));
  const colW = (w - 32) / 4;
  FINDING_CLASSES.forEach((cls, i) => {
    const cx = x + 16 + (i % 4) * colW;
    const cy = y + 54 + Math.floor(i / 4) * 64;
    const row = counts.get(cls.id);
    text(ctx, cls.label.toUpperCase(), cx, cy, { size: 10, weight: '700', ink: INK.soft, face: FACE.plain, track: 0.9 });
    figure(ctx, `${row.n}`, cx, cy + 25, 23, row.n > 0 ? cls.ink : INK.faint);
    text(ctx, row.n > 0 ? `${num(row.value)}` : '\u2014', cx + 34, cy + 25, { size: 12, weight: '700', ink: row.n > 0 ? INK.main : INK.faint, face: FACE.figures });
    ctx.save();
    ctx.fillStyle = withAlpha(cls.ink, 0.22);
    ctx.fillRect(cx, cy + 33, colW - 18, 7);
    ctx.fillStyle = cls.ink;
    ctx.fillRect(cx, cy + 33, (colW - 18) * (row.n / most), 7);
    ctx.restore();
    text(ctx, `\u00d7${cls.rarity} \u00b7 ${cls.label === 'Old chart' ? 'reveals a route' : cls.effect === 'air' ? 'gives air back' : cls.effect === 'days' ? 'gives days back' : cls.effect === 'route' ? 'reveals a route' : 'worth its weight'}`, cx, cy + 50, { size: 9.5, weight: '600', ink: INK.faint, face: FACE.plain });
  });
}

/** The arcs as a column of bars: how much of each band has been read out. */
export function drawArcProgress(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'the reach, arc by arc', x + 16, y + 22);
  rule(ctx, x + 16, y + 30, x + w - 16);
  for (let depth = 1; depth <= 6; depth += 1) {
    const row = run.chart.byReach[depth];
    const read = row.filter((p) => p.scanned || p.landed).length;
    const ry = y + 50 + (depth - 1) * 24;
    const reached = depth <= run.deepest;
    text(ctx, `ARC ${depth}`, x + 16, ry, { size: 11, weight: '700', ink: reached ? INK.gold : INK.faint, face: FACE.plain, track: 0.8 });
    const barX = x + 66;
    const barW = w - 66 - 70;
    ctx.save();
    ctx.fillStyle = withAlpha(INK.main, 0.1);
    ctx.fillRect(barX, ry - 9, barW, 11);
    ctx.fillStyle = withAlpha(reached ? INK.gold : INK.faint, 0.85);
    ctx.fillRect(barX, ry - 9, barW * (read / row.length), 11);
    ctx.restore();
    text(ctx, `${read} / ${row.length}`, x + w - 16, ry, { size: 11.5, weight: '700', ink: reached ? INK.main : INK.faint, align: 'right', face: FACE.figures });
  }
}
