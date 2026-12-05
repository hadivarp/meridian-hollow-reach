// The instrument panels down the right of the sheet and along its foot. Each one carries a
// small-caps header and exactly one figure set large enough to read when the sheet is
// shrunk to a thumbnail: a panel that cannot say its piece at that size is not drawn at all.

import { FINDING_CLASSES } from '../findings.js';
import { chainMultiplier } from '../ledger.js';
import { COMMISSION_DAYS, daysLeft, homeDistance } from '../state.js';
import { airHome } from '../voyage.js';
import { FACE, INK, PAPER, fit, figure, label, num, panel, roundRect, rule, text } from './ink.js';
import { drawWorld, withAlpha } from './worlds.js';

/**
 * The top bar: the ship, then the four figures that decide every move, then the one figure
 * that decides whether there will be another move at all. Each cell carries a small-caps
 * name and a single value set large enough to read when the sheet is shrunk to a thumbnail.
 */
export function drawTopBar(ctx, w, run) {
  ctx.save();
  ctx.fillStyle = '#2b2219';
  ctx.fillRect(0, 0, w, TOP_BAR);
  text(ctx, 'MERIDIAN', 22, 42, { size: 30, weight: '700', ink: '#f2e6c8', face: FACE.hand, track: 1.6 });
  text(ctx, 'THE HOLLOW REACH', 214, 28, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.6), face: FACE.plain, track: 1.5 });
  text(ctx, 'Surveyor Ines Calder', 214, 46, { size: 12, weight: '500', ink: withAlpha('#f2e6c8', 0.72), face: FACE.hand });

  // The home alarm, far right: the question the whole game turns on, answered in one figure.
  const need = Math.round(airHome(run.ship, homeDistance(run)));
  const spare = Math.round(run.ship.air) - need;
  const short = spare < 0;
  const alarmW = 254;
  const alarmX = w - alarmW - 18;
  ctx.fillStyle = short ? '#b0472f' : withAlpha('#44743a', 0.92);
  roundRect(ctx, alarmX, 9, alarmW, TOP_BAR - 18, 4);
  ctx.fill();
  text(ctx, run.at.port ? 'SHE IS HOME' : short ? 'SHE CANNOT GET HOME' : 'THE WAY HOME', alarmX + 16, 27, {
    size: 10, weight: '700', ink: withAlpha('#ffffff', 0.8), face: FACE.plain, track: 1.5,
  });
  const alarm = run.at.port ? 'ALONGSIDE' : short ? `SHORT ${Math.abs(spare)} AIR` : `${need} AIR \u00b7 ${spare} SPARE`;
  text(ctx, alarm, alarmX + 16, 55, { size: 24, weight: '700', ink: '#fff6e2', face: FACE.figures, track: -0.4 });

  const cells = [
    { k: 'DAY', v: `${Math.round(run.day)}`, of: `/${COMMISSION_DAYS}`, ink: daysLeft(run) < 24 ? '#e6a04a' : '#f2e6c8' },
    { k: 'AIR', v: `${Math.round(run.ship.air)}`, of: `/${Math.round(run.ship.tank)}`, ink: short ? '#e07a56' : '#8fc9bf' },
    { k: 'HOLD', v: num(run.hold.reduce((sum, e) => sum + e.value, 0)), of: `${run.hold.length} cr`, ink: '#f0c24a' },
    { k: 'BANKED', v: num(run.banked), of: '', ink: '#a8d08a' },
  ];
  let x = alarmX - 22;
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    const cell = cells[i];
    const ofW = cell.of === '' ? 0 : textWidth(ctx, cell.of, { size: 11, weight: '600', face: FACE.plain }) + 6;
    const vW = textWidth(ctx, cell.v, { size: 34, weight: '700', face: FACE.figures, track: -0.8 });
    if (cell.of !== '') text(ctx, cell.of, x, 50, { size: 11, weight: '600', ink: withAlpha('#f2e6c8', 0.5), align: 'right', face: FACE.plain });
    text(ctx, cell.v, x - ofW, 50, { size: 34, weight: '700', ink: cell.ink, align: 'right', face: FACE.figures, track: -0.8 });
    text(ctx, cell.k, x, 22, { size: 10, weight: '700', ink: withAlpha('#f2e6c8', 0.6), align: 'right', face: FACE.plain, track: 1.4 });
    x -= vW + ofW + 40;
  }
  ctx.restore();
}

/** How tall the top bar is, so every screen puts its sheet under the same line. */
export const TOP_BAR = 64;

/** The one rule, in the band under the top bar: the whole game in a line. */
export function drawRuleBand(ctx, w, y) {
  ctx.save();
  ctx.fillStyle = '#b0472f';
  ctx.fillRect(0, y, w, 34);
  text(ctx, 'ONE RULE', 22, y + 22, { size: 10, weight: '700', ink: withAlpha('#ffffff', 0.72), face: FACE.plain, track: 1.6 });
  text(ctx, 'THE DEEPER THE FINDING, THE MORE IT PAYS — AND ONLY A CHART BROUGHT HOME PAYS AT ALL', w * 0.5, y + 21, {
    size: 15, weight: '700', ink: '#fff6e2', align: 'center', face: FACE.plain, track: 0.9,
  });
  ctx.restore();
}

/**
 * The right rail. Four panels, and every one of them answers in a single figure set large
 * enough to survive the contact sheet: where she lies, the choice in front of her with each
 * way costed, what the plate last paid with the arithmetic in full, and what bit last.
 */
export function drawRail(ctx, x, y, w, h, run, reachable) {
  const gap = 10;
  const heights = [112, 212, 132, 78];
  const total = heights.reduce((sum, n) => sum + n, 0) + gap * (heights.length - 1);
  const squeeze = Math.min(1, h / total);
  const H = heights.map((n) => n * squeeze);
  let top = y;
  top = drawWhereSheLies(ctx, x, top, w, H[0], run) + gap;
  top = drawTheChoice(ctx, x, top, w, H[1], run, reachable) + gap;
  top = drawPlate(ctx, x, top, w, H[2], run) + gap;
  drawBiting(ctx, x, top, w, H[3], run);
}

/**
 * Where she lies, with the world itself drawn beside its name. A chart can only give a world
 * a few pixels; this is the one place on the sheet where the body she is working is rendered
 * big enough to read as a place, which is what the fourth criterion asks for.
 */
function drawWhereSheLies(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'where she lies', x + 14, y + 20);
  const world = run.at;
  const r = 34;
  const cx = x + 14 + r;
  const cy = y + 32 + r;
  if (!world.port) {
    const NOMINAL = 24;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(r / NOMINAL, r / NOMINAL);
    drawWorld(ctx, world, 0, 0, NOMINAL, 1);
    ctx.restore();
  }
  const tx = world.port ? x + 14 : cx + r + 14;
  const tw = w - (tx - x) - 14;
  text(ctx, fit(ctx, world.port ? 'Candle Quay' : world.name, tw, { size: 27, weight: '700', face: FACE.hand }), tx, y + 56, {
    size: 27, weight: '700', ink: INK.main, face: FACE.hand,
  });
  text(ctx, world.port ? 'home port \u00b7 bank the hold here' : `${world.kind.name} \u00b7 arc ${world.reach}`, tx, y + 74, {
    size: 12, weight: '700', ink: INK.soft, face: FACE.plain,
  });
  text(ctx, world.port ? '' : `EVERYTHING HERE PAYS \u00d7${world.reach}`, tx, y + 90, {
    size: 11, weight: '700', ink: INK.gold, face: FACE.plain, track: 0.7,
  });
  return y + h;
}

/**
 * The choice. Criterion two asks for fuel and time that make a route a decision, so every way
 * out of this world is costed on the sheet and the one the air cannot pay for is struck out:
 * the reader can see the decision being made, not just its result.
 */
function drawTheChoice(ctx, x, y, w, h, run, reachable) {
  panel(ctx, x, y, w, h);
  label(ctx, 'the choice in front of her', x + 14, y + 20);
  const home = airHome(run.ship, homeDistance(run));
  const options = reachable
    .slice()
    .sort((a, b) => (b.world.reach - a.world.reach) || (b.world.held - a.world.held))
    .slice(0, 3);
  if (options.length === 0) {
    text(ctx, 'nowhere left to sail', x + 14, y + 52, { size: 17, weight: '600', ink: INK.faint, face: FACE.hand });
    return y + h;
  }
  const rowH = Math.min(50, (h - 54) / options.length);
  options.forEach((move, i) => {
    const ry = y + 34 + i * rowH;
    const deeper = move.world.reach > run.at.reach;
    const ink = !move.safe ? INK.red : deeper ? INK.green : INK.soft;
    ctx.save();
    ctx.fillStyle = withAlpha(ink, i === 0 && move.safe ? 0.1 : 0.04);
    ctx.fillRect(x + 10, ry - 2, w - 20, rowH - 6);
    ctx.restore();
    text(ctx, `${i + 1}`, x + 18, ry + 20, { size: 15, weight: '700', ink: INK.red, face: FACE.figures });
    text(ctx, fit(ctx, move.world.name, w - 128, { size: 17, weight: '700', face: FACE.hand }), x + 38, ry + 16, {
      size: 17, weight: '700', ink: INK.main, face: FACE.hand,
    });
    text(ctx, `${move.cost.air.toFixed(1)} air \u00b7 ${move.cost.days.toFixed(1)} days`, x + 38, ry + 32, {
      size: 11.5, weight: '600', ink: INK.soft, face: FACE.figures,
    });
    // The one figure that decides the row: what the arc it reaches pays.
    text(ctx, `\u00d7${move.world.reach}`, x + w - 16, ry + 22, {
      size: 26, weight: '700', ink: move.safe ? (deeper ? INK.green : INK.main) : INK.red, align: 'right', face: FACE.figures,
    });
    text(ctx, move.safe ? `${Math.round(move.margin)} air spare after` : 'she would not get back', x + w - 16, ry + 36, {
      size: 10, weight: '700', ink: move.safe ? INK.faint : INK.red, align: 'right', face: FACE.plain,
    });
  });
  text(ctx, `OR TURN FOR HOME \u00b7 ${Math.round(home)} AIR`, x + 14, y + h - 12, {
    size: 11, weight: '700', ink: INK.blue, face: FACE.plain, track: 0.9,
  });
  return y + h;
}

/** The arithmetic, in full, on the finding that paid last: the one rule being computed. */
function drawPlate(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'what the plate said', x + 14, y + 20);
  const last = run.log[0];
  if (last === undefined) {
    text(ctx, 'nothing read yet', x + 14, y + 50, { size: 17, weight: '600', ink: INK.faint, face: FACE.hand });
    return y + h;
  }
  text(ctx, fit(ctx, `${last.label} \u00b7 ${last.name}`, w - 28, { size: 15, weight: '700', face: FACE.plain }), x + 14, y + 40, {
    size: 15, weight: '700', ink: last.ink, face: FACE.plain,
  });
  figure(ctx, `+${num(last.value)}`, x + 14, y + 84, 42, INK.main);
  rule(ctx, x + 14, y + 95, x + w - 14);
  text(ctx, fit(ctx, last.line, w - 28, { size: 12.5, weight: '700', face: FACE.figures }), x + 14, y + 114, {
    size: 12.5, weight: '700', ink: INK.soft, face: FACE.figures,
  });
  return y + h;
}

function drawBiting(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'what bit last', x + 14, y + 20);
  const hazard = run.hazards[0];
  if (hazard === undefined) {
    text(ctx, 'the Reach has been kind', x + 14, y + 48, { size: 17, weight: '600', ink: INK.faint, face: FACE.hand });
    return y + h;
  }
  text(ctx, fit(ctx, hazard.name, w - 28, { size: 21, weight: '700', face: FACE.hand }), x + 14, y + 48, { size: 21, weight: '700', ink: INK.red, face: FACE.hand });
  text(ctx, fit(ctx, hazard.counter, w - 28, { size: 11.5, weight: '600', face: FACE.plain }), x + 14, y + 68, { size: 11.5, weight: '600', ink: INK.soft, face: FACE.plain });
  return y + h;
}

/** The survey log along the foot: the last findings, newest first, each with its worth. */
export function drawLog(ctx, x, y, w, h, run, rowCap = 4) {
  panel(ctx, x, y, w, h);
  label(ctx, 'survey log', x + 12, y + 18);
  text(ctx, `${run.log.length} entries this commission`, x + w - 12, y + 18, { size: 10, weight: '600', ink: INK.faint, align: 'right', face: FACE.plain });
  rule(ctx, x + 12, y + 25, x + w - 12);
  const rows = Math.min(rowCap, run.log.length);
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
  text(ctx, 'WORLDS READ', x + 16, y + 68, { size: 9.5, weight: '700', ink: withAlpha('#f2e6c8', 0.55), face: FACE.plain, track: 1 });
  figure(ctx, `ARC ${run.deepest}`, x + 16, y + 102, 29, '#e6a04a');
  text(ctx, 'DEEPEST REACHED', x + 16, y + 116, { size: 9.5, weight: '700', ink: withAlpha('#f2e6c8', 0.55), face: FACE.plain, track: 1 });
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

/**
 * The event in front of her, with all three ways out costed twice over: what each pays or
 * takes now, and what it writes down against her for later. This is the decision the second
 * criterion asks to see, and it is on the cover whenever the Reach has something to say.
 */
export function drawEvent(ctx, x, y, w, h, run) {
  const event = run.event;
  panel(ctx, x, y, w, h, { fill: '#2b2219', edge: '#2b2219' });
  const cream = '#f2e6c8';
  text(ctx, 'EVENT \u00b7 ONE OF 12 \u00b7 THREE WAYS OUT', x + 16, y + 20, { size: 10, weight: '700', ink: withAlpha(cream, 0.6), face: FACE.plain, track: 1.4 });
  text(ctx, fit(ctx, event.title, w - 32, { size: 20, weight: '700', face: FACE.hand }), x + 16, y + 44, {
    size: 20, weight: '700', ink: '#e6a04a', face: FACE.hand,
  });
  const cardW = (w - 32 - 16) / 3;
  event.options.forEach((option, i) => {
    const cx = x + 16 + i * (cardW + 8);
    const cy = y + 54;
    const ch = h - 62;
    ctx.save();
    ctx.fillStyle = withAlpha(cream, 0.08);
    roundRect(ctx, cx, cy, cardW, ch, 3);
    ctx.fill();
    ctx.strokeStyle = withAlpha(cream, 0.22);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    text(ctx, `[${i + 1}]`, cx + 10, cy + 18, { size: 12, weight: '700', ink: '#e6a04a', face: FACE.figures });
    text(ctx, fit(ctx, option.name.toUpperCase(), cardW - 44, { size: 12, weight: '700', face: FACE.plain, track: 0.6 }), cx + 34, cy + 18, {
      size: 12, weight: '700', ink: cream, face: FACE.plain, track: 0.6,
    });
    text(ctx, 'NOW', cx + 10, cy + 38, { size: 9.5, weight: '700', ink: withAlpha(cream, 0.5), face: FACE.plain, track: 1 });
    text(ctx, fit(ctx, option.now.line, cardW - 50, { size: 12, weight: '700', face: FACE.plain }), cx + 46, cy + 38, {
      size: 12, weight: '700', ink: option.now.amount >= 0 ? '#a8d08a' : '#e07a56', face: FACE.plain,
    });
    text(ctx, 'LATER', cx + 10, cy + 56, { size: 9.5, weight: '700', ink: withAlpha(cream, 0.5), face: FACE.plain, track: 1 });
    text(ctx, fit(ctx, option.later.line, cardW - 50, { size: 11, weight: '600', face: FACE.plain }), cx + 46, cy + 56, {
      size: 11, weight: '600', ink: withAlpha(cream, 0.82), face: FACE.plain,
    });
  });
}

/** What she has already promised and not yet paid: the debts the events wrote down. */
export function drawOwed(ctx, x, y, w, h, run) {
  panel(ctx, x, y, w, h);
  label(ctx, 'promised, not yet paid', x + 14, y + 20);
  rule(ctx, x + 14, y + 27, x + w - 14);
  const owed = run.pending ?? [];
  if (owed.length === 0) {
    text(ctx, 'she owes the Reach nothing', x + 14, y + 50, { size: 14, weight: '600', ink: INK.faint, face: FACE.hand });
    return;
  }
  owed.slice(0, 3).forEach((debt, i) => {
    const ry = y + 46 + i * 22;
    const due = debt.atPort ? 'at the quay' : `day ${Math.round(debt.dueDay)}`;
    text(ctx, due.toUpperCase(), x + 14, ry, { size: 9.5, weight: '700', ink: INK.red, face: FACE.plain, track: 0.8 });
    text(ctx, fit(ctx, debt.line, w - 110, { size: 12.5, weight: '600', face: FACE.hand }), x + 92, ry, {
      size: 12.5, weight: '600', ink: INK.main, face: FACE.hand,
    });
  });
}
