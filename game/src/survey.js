// Scanning a world and setting the rover down on it: the two things the cutter does when it
// stops. A scan reads what the world holds from orbit; a landing reaches what a scan cannot,
// for more air and more risk. Both answer into the survey log, and both can break the chain.

import { rollFinding } from './findings.js';
import { HAZARDS, rollHazard, rolls } from './hazards.js';
import { breakdown, valueOf } from './ledger.js';
import { LAND_COST, SCAN_COST } from './voyage.js';

/**
 * Scan `world` from orbit. Returns the findings it answered with, the hazard it cost if the
 * Reach bit, and the log lines to print. The world remembers what has already been taken.
 */
export function scanWorld(run, world) {
  const ship = run.ship;
  spend(run, SCAN_COST);
  world.scanned = true;
  const reads = Math.min(world.held, ship.scanDepth);
  const found = [];
  for (let i = 0; i < reads; i += 1) {
    if (world.held <= 0) break;
    world.held -= 1;
    found.push(take(run, world, false));
  }
  const hazard = bite(run, world);
  settleChain(run, found.length, hazard);
  return { action: 'scan', world, found, hazard };
}

/**
 * Set the rover down. Only some kinds take a landing. It reads deeper than a scan, always
 * finds something, and is where the Reach bites hardest.
 */
export function landRover(run, world) {
  if (!world.kind.landable) return { action: 'land', world, found: [], hazard: null, refused: true };
  spend(run, LAND_COST);
  world.landed = true;
  const reads = Math.max(1, Math.min(world.held, run.ship.scanDepth + 1 + run.ship.roverDepth));
  const found = [];
  for (let i = 0; i < reads; i += 1) {
    if (world.held <= 0) break;
    world.held -= 1;
    found.push(take(run, world, true));
  }
  const hazard = bite(run, world, 1.25);
  settleChain(run, found.length, hazard);
  return { action: 'land', world, found, hazard };
}

/** One finding into the hold, valued at the chain as it stands. */
function take(run, world, fromRover) {
  const finding = rollFinding(run.random, world.reach, world);
  if (fromRover && run.random() < 0.3) finding.intact = true;
  if (run.ship.bell && !run.arcsScanned.has(world.reach)) run.chain = Math.max(run.chain, 2);
  const { value } = valueOf(finding, run.chain);
  const entry = { ...finding, value, line: breakdown(finding, run.chain), day: Math.round(run.day) };
  run.arcsScanned.add(world.reach);
  world.found.push(entry);
  if (run.hold.length < run.ship.holdLimit) run.hold.push(entry);
  else run.overflow += 1;
  run.log.unshift(entry);
  if (run.log.length > 40) run.log.pop();
  return entry;
}

/** Whether the Reach bit, and what it took if it did. */
function bite(run, world, scale = 1) {
  if (!rolls(run.random, { risk: world.kind.risk * scale }, run.ship)) return null;
  const hazard = rollHazard(run.random, world.reach);
  const cost = { ...hazard.cost };
  if (hazard.id === 'leak' && run.ship.patch) cost.air = Math.round(cost.air / 2);
  if (hazard.id === 'dust' && run.ship.roverSafety > 0) cost.air = Math.round(cost.air / 2);
  if (hazard.id === 'cold' && run.ship.lagging) cost.air = 4;
  if (hazard.id === 'shear' && run.ship.cradle) return null;
  if (hazard.id === 'debris' && run.ship.cradle) cost.hold = 0;
  if (hazard.id === 'fog' && run.ship.wide) return null;
  if (hazard.id === 'seize' && run.ship.lagging) cost.air = 3;
  spend(run, cost);
  if (cost.hold) {
    for (let i = 0; i < cost.hold && run.hold.length > 0; i += 1) run.hold.pop();
  }
  run.hazards.unshift({ ...hazard, cost, day: Math.round(run.day) });
  if (run.hazards.length > 12) run.hazards.pop();
  return { ...hazard, cost };
}

/** The chain lengthens on an answer and breaks on a bite or a silent world. */
function settleChain(run, foundCount, hazard) {
  if (hazard !== null && hazard.breaksChain) run.chain = 0;
  else if (foundCount > 0) run.chain += 1;
  else run.chain = 0;
}

/** Take air and days off the run, never below zero air. */
function spend(run, cost) {
  if (cost.air) run.ship.air = Math.max(0, run.ship.air - cost.air);
  if (cost.days) run.day += cost.days;
}

/** The hazard record by id, for the panel that names the counter. */
export function hazardById(id) {
  return HAZARDS.find((h) => h.id === id) ?? null;
}
