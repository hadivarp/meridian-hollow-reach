// The run: one commission of 120 days in the Hollow Reach. The cutter sails legs, scans,
// lands, and comes home to Candle Quay to bank what it carries. Everything the screens draw
// is read off this object, so a screenshot can never claim something the rules did not do.

import { buildChart, distanceHome, neighbours, worldCount } from './chart.js';
import { holdValue } from './ledger.js';
import { REFITS, offered, fit } from './refit.js';
import { WORLD_KINDS } from './worlds.js';
import { FINDING_CLASSES, findingCount } from './findings.js';
import { HAZARDS } from './hazards.js';
import { eventCount, fires, optionCount, rollEvent } from './events.js';
import { makeRandom } from './random.js';
import { landRover, scanWorld } from './survey.js';
import { COMMISSION_DAYS, airHome, canCommit, legCost, marginAfter, newShip, TANK } from './voyage.js';

export const PHASE_CHART = 'chart';
export const PHASE_PORT = 'port';
export const PHASE_EVENT = 'event';
export const PHASE_SURFACE = 'surface';
export const PHASE_OVER = 'over';

/** A fresh commission on `seed`. */
export function newRun(seed) {
  const chart = buildChart(seed);
  return {
    seed,
    chart,
    random: makeRandom(seed * 48271 + 7),
    ship: newShip(),
    at: chart.port,
    trail: [chart.port.id],
    event: null,
    pending: [],
    settled: [],
    day: 0,
    banked: 0,
    hold: [],
    log: [],
    hazards: [],
    chain: 0,
    overflow: 0,
    voyage: 1,
    deepest: 0,
    arcsScanned: new Set(),
    phase: PHASE_CHART,
    headline: 'CLEAR OF THE QUAY',
    note: 'the Reach is six arcs deep and nobody has charted the far one',
    callouts: [],
    offer: null,
    ended: null,
  };
}

/** Days left on the commission. */
export function daysLeft(run) {
  return Math.max(0, COMMISSION_DAYS - run.day);
}

/** The shortest way home from where the cutter is, in chart units. */
export function homeDistance(run) {
  return distanceHome(run.chart, run.at.id);
}

/** Everything the cutter could do from here, each with what it costs and whether it is safe. */
export function moves(run) {
  const out = [];
  for (const step of neighbours(run.chart, run.at.id)) {
    const homeFromFar = distanceHome(run.chart, step.world.id);
    out.push({
      kind: 'sail',
      world: step.world,
      length: step.length,
      cost: legCost(run.ship, step.length),
      safe: canCommit(run.ship, step.length, homeFromFar),
      margin: marginAfter(run.ship, step.length, homeFromFar),
    });
  }
  return out;
}

/** Sail to a world one leg away. */
export function sailTo(run, world) {
  const step = neighbours(run.chart, run.at.id).find((n) => n.world.id === world.id);
  if (step === undefined) return false;
  const cost = legCost(run.ship, step.length);
  run.ship.air = Math.max(0, run.ship.air - cost.air);
  run.day += cost.days;
  const from = run.at;
  run.at = world;
  run.trail.push(world.id);
  if (run.trail.length > 26) run.trail.shift();
  // The heading she came in on, so the chart can show which way she is running.
  run.bearing = Math.atan2(world.y - from.y, world.x - from.x);
  run.lastLeg = { air: cost.air, days: cost.days, length: step.length, from: from.name };
  run.deepest = Math.max(run.deepest, world.reach);
  run.callouts = [];
  if (world.port) return bankAtPort(run);
  run.headline = `${world.name.toUpperCase()} · ${world.kind.name.toUpperCase()}`;
  run.note = world.kind.blurb;
  settleDue(run);
  // The Reach may have something to say when she arrives, and it says it more often out deep.
  if (fires(run.random, world)) {
    run.event = rollEvent(run.random, world);
    run.phase = PHASE_EVENT;
    run.headline = run.event.title;
    run.note = run.event.line;
  }
  checkEnd(run);
  return true;
}

/** Scan where the cutter is. */
export function scanHere(run) {
  if (run.at.port || run.at.held <= 0) return null;
  const result = scanWorld(run, run.at);
  announce(run, result);
  checkEnd(run);
  return result;
}

/** Put the rover down where the cutter is. */
export function landHere(run) {
  if (run.at.port) return null;
  const result = landRover(run, run.at);
  announce(run, result);
  checkEnd(run);
  if (run.phase === PHASE_CHART && result.refused !== true) run.phase = PHASE_SURFACE;
  return result;
}

/** Bring the rover up and go back to the chart. */
export function leaveSurface(run) {
  if (run.phase !== PHASE_SURFACE) return false;
  run.phase = PHASE_CHART;
  return true;
}

/**
 * Take one of the three ways out of the event in front of her. The now is paid at once and
 * the later is written down and carried until the day it falls due, or until she is alongside.
 */
export function chooseEvent(run, index) {
  if (run.phase !== PHASE_EVENT || run.event === null) return false;
  const option = run.event.options[index];
  if (option === undefined) return false;
  apply(run, option.now);
  if (option.later.kind !== 'none') {
    run.pending.push({
      ...option.later,
      dueDay: typeof option.later.when === 'number' ? run.day + option.later.when : null,
      atPort: option.later.when === 'port',
      from: run.event.title,
    });
  }
  run.lastChoice = { event: run.event.title, name: option.name, now: option.now.line, later: option.later.line };
  run.event = null;
  run.phase = PHASE_CHART;
  run.headline = option.name.toUpperCase();
  run.note = `now ${option.now.line} \u00b7 later ${option.later.line}`;
  run.callouts = [{ text: option.now.line.toUpperCase(), kind: option.now.amount >= 0 ? 'gain' : 'loss', ink: option.now.amount >= 0 ? '#44743a' : '#b0472f' }];
  checkEnd(run);
  return true;
}

/** Everything owed that has now fallen due, paid in the order it was promised. */
export function settleDue(run) {
  const still = [];
  for (const debt of run.pending) {
    if (debt.atPort || (debt.dueDay !== null && run.day < debt.dueDay)) { still.push(debt); continue; }
    apply(run, debt);
    run.settled.unshift({ line: debt.line, from: debt.from, day: Math.round(run.day) });
  }
  run.pending = still;
  if (run.settled.length > 8) run.settled.length = 8;
}

/** What one consequence does to the run. Every kind here moves a number the rules read. */
function apply(run, effect) {
  const ship = run.ship;
  switch (effect.kind) {
    case 'air': ship.air = Math.max(0, Math.min(ship.tank, ship.air + effect.amount)); break;
    case 'days': run.day -= effect.amount; break;
    case 'tank': ship.tank += effect.amount; ship.air = Math.min(ship.tank, ship.air + effect.amount); break;
    case 'rover': ship.roverDepth += effect.amount; break;
    case 'crate': for (let i = 0; i < -effect.amount && run.hold.length > 0; i += 1) run.hold.pop(); break;
    case 'value': run.owed = (run.owed ?? 0) + effect.amount; break;
    case 'chain': run.chain = 0; break;
    case 'chainset': run.chain = Math.max(run.chain, effect.amount); break;
    case 'reveal': chartWorlds(run, effect.amount); break;
    case 'finding': for (let i = 0; i < effect.amount; i += 1) scanHere(run); break;
    default: break;
  }
}

/** Open `n` unread worlds on the chart: what they hold shows without a scan. */
function chartWorlds(run, n) {
  const dark = run.chart.worlds.filter((w) => !w.port && !w.charted && !w.scanned);
  for (let i = 0; i < n && i < dark.length; i += 1) dark[i].charted = true;
}

/** Bank the hold at Candle Quay, refill the tank, and offer the refits in stock. */
function bankAtPort(run) {
  for (const debt of run.pending.filter((d) => d.atPort)) {
    apply(run, debt);
    run.settled.unshift({ line: debt.line, from: debt.from, day: Math.round(run.day) });
  }
  run.pending = run.pending.filter((d) => !d.atPort);
  const value = holdValue(run.hold) + (run.owed ?? 0);
  run.owed = 0;
  run.banked += Math.max(0, value);
  run.landedCrates = (run.landedCrates ?? 0) + run.hold.length;
  run.lastBank = { value, crates: run.hold.length, day: Math.round(run.day) };
  run.hold = [];
  run.ship.air = run.ship.tank;
  run.chain = 0;
  run.voyage += 1;
  run.offer = offered(run.random, run.ship);
  run.phase = PHASE_PORT;
  run.headline = value > 0 ? `CHART IN · ${value.toLocaleString('en-US')} BANKED` : 'ALONGSIDE AT CANDLE QUAY';
  run.note = `voyage ${run.voyage - 1} paid off; the tank is full again at ${Math.round(run.ship.tank)}`;
  checkEnd(run);
  return true;
}

/** Buy a refit at port. */
export function buyRefit(run, refit) {
  if (run.banked < refit.cost || run.ship.refits.includes(refit.id)) return false;
  run.banked -= refit.cost;
  fit(run.ship, refit);
  run.offer = run.offer.filter((r) => r.id !== refit.id);
  return true;
}

/** Leave port and start the next voyage. */
export function leavePort(run) {
  run.phase = PHASE_CHART;
  run.offer = null;
  run.headline = 'CLEAR OF THE QUAY';
  run.note = `voyage ${run.voyage} · ${Math.round(daysLeft(run))} days of the commission left`;
  return true;
}

/** Turn an action into the headline and the floating callouts the chart draws. */
function announce(run, result) {
  const found = result.found;
  run.callouts = [];
  if (found.length > 0) {
    const best = found.reduce((a, b) => (b.value > a.value ? b : a));
    run.headline = `${best.label.toUpperCase()} · ${best.name.toUpperCase()}`;
    run.note = result.action === 'land' ? `the rover walked it out of ${run.at.kind.name.toLowerCase()}` : `read off the plate in orbit of ${run.at.name}`;
    run.callouts.push({ text: `+${best.value.toLocaleString('en-US')}`, kind: 'gain', ink: best.ink });
    if (run.chain >= 2) run.callouts.push({ text: `CHAIN ×${(1 + run.chain * 0.1).toFixed(1)}`, kind: 'chain', ink: '#2f6f6a' });
  } else {
    run.headline = `${run.at.name.toUpperCase()} · NOTHING ON THE PLATE`;
    run.note = 'the chain breaks on a world that answers nothing';
  }
  if (result.hazard !== null) {
    run.headline = `${result.hazard.name.toUpperCase()}`;
    run.note = result.hazard.line;
    const cost = result.hazard.cost;
    const parts = [];
    if (cost.air) parts.push(`-${cost.air} AIR`);
    if (cost.days) parts.push(`-${cost.days} DAYS`);
    if (cost.hold) parts.push('-1 CRATE');
    run.callouts.push({ text: parts.join('  '), kind: 'loss', ink: '#b04a3a' });
  }
}

/** Whether the commission is over, and why. */
function checkEnd(run) {
  if (daysLeft(run) <= 0) {
    run.phase = PHASE_OVER;
    run.ended = run.at.port ? 'the commission ran out alongside' : 'the commission ran out with the hold still aboard';
    if (!run.at.port) run.hold = [];
  } else if (run.ship.air <= 0 && !run.at.port) {
    run.phase = PHASE_OVER;
    run.ended = 'the air ran out short of Candle Quay';
    run.hold = [];
  } else if (run.ship.air < airHome(run.ship, homeDistance(run)) - 0.5 && !run.at.port) {
    run.stranded = true;
  } else {
    run.stranded = false;
  }
}

/** The one-line inventory the chart prints along its foot. */
export function almanac(run) {
  return `${worldCount(run.chart)} worlds on 6 arcs \u00b7 ${WORLD_KINDS.length} kinds \u00b7 ${findingCount()} findings in ${FINDING_CLASSES.length} classes \u00b7 ${HAZARDS.length} hazards \u00b7 ${eventCount()} events with ${optionCount()} ways out \u00b7 ${REFITS.length} refits \u00b7 ${COMMISSION_DAYS}-day commission`;
}

export { COMMISSION_DAYS, TANK, holdValue, worldCount };
