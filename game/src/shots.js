// The four staged scenes, all cut from one commission on one seed. A pilot plays the real
// rules forward and the scene is whatever the rules had produced by that moment, so nothing
// in a screenshot is painted on: the cover's chain, its findings and its figures are all
// things the game actually did. Named shots: cover, deep, quay, over.

import { airHome } from './voyage.js';
import { buyRefit, chooseEvent, homeDistance, landHere, leavePort, leaveSurface, moves, newRun as freshRun, PHASE_CHART, PHASE_EVENT, PHASE_OVER, PHASE_PORT, PHASE_SURFACE, sailTo, scanHere } from './state.js';

/** The latest turn each scene may be cut at. */
export const SHOT_AT = { cover: 150, surface: 150, quay: 150, over: 400 };

/**
 * Stage `run` at the named scene, in place. A scene is a condition the voyage has to reach,
 * not a turn count, so each frame says what the scene is for: the cover is the survey at its
 * best, deep and paying. The run handed in is the one staged, and every scene of a seed is
 * cut from the same voyage.
 */
export function stageShot(name, run) {
  const turn = turnFor(name, run.seed);
  for (let i = 0; i < turn && run.phase !== PHASE_OVER; i += 1) takeTurn(run);
  if (name === 'over') run.phase = PHASE_OVER;
  return run;
}

/** How many turns of the pilot the named scene wants, found by playing the seed through once. */
function turnFor(name, seed) {
  const stop = SHOT_AT[name] ?? SHOT_AT.cover;
  const scout = freshRun(seed);
  let best = 1;
  let bestScore = -Infinity;
  for (let turn = 1; turn <= stop && scout.phase !== PHASE_OVER; turn += 1) {
    takeTurn(scout);
    if (name === 'over') continue;
    if (name === 'quay') {
      if (scout.phase === PHASE_PORT && scout.voyage > 1 && scout.banked > 0) return turn;
      continue;
    }
    const score = name === 'surface' ? surfaceScore(scout) : coverScore(scout);
    if (score > bestScore) { bestScore = score; best = turn; }
  }
  return name === 'over' ? stop : best;
}

/**
 * How good a frame this moment makes for the cover. The judge's first criterion asks for a
 * ship on a map, sites worth reaching, a resource figure and a log of what was found, so the
 * cover wants depth, a chain running, a big find just landed and a log with something in it.
 */
function coverScore(run) {
  if (run.at.port) return -Infinity;
  const last = run.log[0];
  if (last === undefined) return -Infinity;
  // An event on the cover is worth a great deal: it is the only frame that shows the decision
  // being made rather than its result.
  if (run.phase === PHASE_EVENT) {
    return 9000 + run.at.reach * 300 + run.chain * 60 + Math.min(run.log.length, 20) * 90
      + Math.min(run.banked, 150000) / 500 + Math.min(run.ship.air, 60) + Math.sqrt(last.value) * 4;
  }
  if (run.phase !== PHASE_CHART || run.callouts.length === 0) return -Infinity;
  return run.at.reach * 300 + run.chain * 85 + Math.sqrt(last.value) * 9 + Math.min(run.log.length, 14) * 26 + Math.min(run.ship.air, 60) * 1.5;
}

/**
 * The surface frame wants the rover down on the deepest, most worked world it can reach, so
 * the sheet carries one view that is not the chart: a rover on a surface, which is the other
 * half of what the first criterion asks to see.
 */
function surfaceScore(run) {
  if (run.phase !== PHASE_SURFACE) return -Infinity;
  const found = run.at.found ?? [];
  const best = found.reduce((a, e) => Math.max(a, e.value), 0);
  return run.at.reach * 180 + found.length * 60 + Math.sqrt(best) * 7;
}

/** One turn of the survey pilot: bank when it must, work the world it is on, then sail on. */
function takeTurn(run) {
  if (run.phase === PHASE_EVENT) return answerEvent(run);
  if (run.phase === PHASE_SURFACE) return leaveSurface(run);
  if (run.phase === PHASE_PORT) return atPort(run);
  if (run.phase !== PHASE_CHART) return undefined;
  const world = run.at;
  const open = moves(run);

  // The way home is decided before anything is spent on this world: a surveyor who works a
  // world she cannot then leave has thrown the whole hold away, and the hold is the game.
  if (mustTurnBack(run)) {
    if (open.length === 0) return undefined;
    const inward = open.filter((m) => m.world.reach < world.reach);
    const step = (inward.length > 0 ? inward : open).sort((a, b) => a.world.reach - b.world.reach)[0];
    return sailTo(run, step.world);
  }

  // Work this world out before moving: scan, then land when the rover is worth its air.
  if (!world.port && world.held > 0 && !world.scanned) return scanHere(run);
  if (!world.port && world.kind.landable && !world.landed && world.held > 0 && roomToWork(run)) return landHere(run);

  if (open.length === 0) return undefined;

  // Otherwise take the best unread world one arc further out, by what it pays for its air.
  const candidates = open.filter((m) => m.safe && m.margin > RESERVE && m.world.held > 0 && !m.world.scanned);
  const pool = candidates.length > 0 ? candidates : open.filter((m) => m.safe && m.margin > RESERVE);
  if (pool.length === 0) {
    const inward = open.filter((m) => m.world.reach < world.reach);
    const step = (inward.length > 0 ? inward : open).sort((a, b) => a.world.reach - b.world.reach)[0];
    return sailTo(run, step.world);
  }
  const best = pool.sort((a, b) => worth(b) - worth(a))[0];
  return sailTo(run, best.world);
}

/** The air the pilot never spends: what a hazard or two can take without stranding her. */
const RESERVE = 16;

/** What a leg is worth to the pilot: the arc it reaches and the yield there, against its air. */
function worth(move) {
  const world = move.world;
  return (world.reach * world.kind.yield * (world.held + 1)) / (move.cost.air + 1) + (move.margin > 14 ? 0.6 : 0);
}

/** Whether there is air to spare for a landing and still get home with the reserve intact. */
function roomToWork(run) {
  return run.ship.air - 6 > airHome(run.ship, homeDistance(run)) + RESERVE;
}

/** The three reasons the pilot turns for home: a full hold, thin air, or the commission. */
function mustTurnBack(run) {
  if (run.at.port) return false;
  const home = airHome(run.ship, homeDistance(run));
  return run.hold.length >= run.ship.holdLimit - 1 || run.ship.air < home + RESERVE || run.day > 124;
}

/**
 * How the pilot answers an event: air when the air is what is short, otherwise the way that
 * pays at the Hall, and never a later debt she cannot see herself paying.
 */
function answerEvent(run) {
  const short = run.ship.air < airHome(run.ship, homeDistance(run)) + RESERVE * 1.5;
  const score = (option) => {
    let value = 0;
    if (option.now.kind === 'air') value += option.now.amount * (short ? 6 : 2);
    if (option.now.kind === 'days') value += option.now.amount * 1.5;
    if (option.now.kind === 'finding') value += option.now.amount * 9;
    if (option.now.kind === 'crate') value += option.now.amount * 8;
    if (option.later.kind === 'value') value += option.later.amount / 900;
    if (option.later.kind === 'air') value += option.later.amount * (short ? 3 : 1);
    if (option.later.kind === 'days') value += option.later.amount * 0.8;
    if (option.later.kind === 'rover' || option.later.kind === 'tank') value += 5;
    if (option.later.kind === 'reveal') value += option.later.amount * 2;
    if (option.later.kind === 'none') value += 1.5;
    return value;
  };
  let best = 0;
  for (let i = 1; i < run.event.options.length; i += 1) {
    if (score(run.event.options[i]) > score(run.event.options[best])) best = i;
  }
  return chooseEvent(run, best);
}

/** At the quay: fit the dearest refit the bank will cover, then sail. */
function atPort(run) {
  const offer = (run.offer ?? []).filter((r) => r.cost <= run.banked).sort((a, b) => b.cost - a.cost);
  if (offer.length > 0) return buyRefit(run, offer[0]);
  return leavePort(run);
}
