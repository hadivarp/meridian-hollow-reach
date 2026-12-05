import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChart, distanceHome, neighbours, worldCount } from '../game/src/chart.js';
import { findingCount, FINDING_CLASSES } from '../game/src/findings.js';
import { WORLD_KINDS } from '../game/src/worlds.js';
import { HAZARDS } from '../game/src/hazards.js';
import { REFITS } from '../game/src/refit.js';
import { breakdown, valueOf, chainMultiplier } from '../game/src/ledger.js';
import { COMMISSION_DAYS, newRun, daysLeft, moves, sailTo, scanHere, landHere, homeDistance, PHASE_OVER, PHASE_PORT } from '../game/src/state.js';
import { airHome } from '../game/src/voyage.js';

test('the almanac line is true of the data', () => {
  assert.equal(WORLD_KINDS.length, 14);
  assert.equal(findingCount(), 128);
  assert.equal(FINDING_CLASSES.length, 8);
  assert.equal(HAZARDS.length, 8);
  assert.equal(REFITS.length, 12);
  assert.equal(COMMISSION_DAYS, 140);
});

test('every chart is connected and has six arcs', () => {
  for (const seed of [1, 7, 23, 404, 9001]) {
    const chart = buildChart(seed);
    assert.equal(chart.byReach.length, 7);
    assert.ok(worldCount(chart) >= 40, `seed ${seed} has ${worldCount(chart)} worlds`);
    for (const world of chart.worlds) {
      assert.ok(Number.isFinite(distanceHome(chart, world.id)), `${world.name} is cut off on seed ${seed}`);
    }
    for (const world of chart.worlds) {
      if (world.port) continue;
      assert.ok(neighbours(chart, world.id).length > 0);
    }
  }
});

test('world names are never repeated on one chart', () => {
  const chart = buildChart(31);
  const names = chart.worlds.map((w) => w.name);
  assert.equal(new Set(names).size, names.length);
});

test('the deeper finding pays more, and the chain is capped', () => {
  const shallow = { base: 180, depth: 1, rarity: 1, intact: false };
  const deep = { ...shallow, depth: 6 };
  assert.equal(valueOf(deep, 0).value, valueOf(shallow, 0).value * 6);
  assert.equal(chainMultiplier(100), 2.5);
  assert.equal(breakdown({ base: 180, depth: 4, rarity: 3, intact: true }, 4), '180 × 4 × 3 × 2 × 1.4 = 6,048');
});

test('a run is deterministic: the same seed plays the same', () => {
  const play = () => {
    const run = newRun(5);
    const trace = [];
    for (let i = 0; i < 40 && run.phase !== PHASE_OVER; i += 1) {
      const out = moves(run).filter((m) => m.safe);
      if (out.length === 0) break;
      const deepest = out.reduce((a, b) => (b.world.reach > a.world.reach ? b : a));
      sailTo(run, deepest.world);
      scanHere(run);
      trace.push(`${Math.round(run.day)}:${Math.round(run.ship.air)}:${run.hold.length}:${run.chain}`);
    }
    return trace.join('|');
  };
  assert.equal(play(), play());
});

test('air never goes negative and the hold is lost when the air runs out', () => {
  const run = newRun(12);
  for (let i = 0; i < 400 && run.phase !== PHASE_OVER; i += 1) {
    const out = moves(run);
    if (out.length === 0) break;
    const deepest = out.reduce((a, b) => (b.world.reach > a.world.reach ? b : a));
    sailTo(run, deepest.world);
    landHere(run);
    scanHere(run);
    assert.ok(run.ship.air >= 0, 'air went negative');
  }
  if (run.ended !== null && run.ended.includes('air ran out')) assert.equal(run.hold.length, 0);
});

test('coming home banks the hold and refills the tank', () => {
  const run = newRun(3);
  const first = moves(run)[0];
  sailTo(run, first.world);
  scanHere(run);
  const carried = run.hold.length;
  run.ship.air = 20;
  sailTo(run, run.chart.port);
  assert.equal(run.phase, PHASE_PORT);
  assert.equal(run.hold.length, 0);
  assert.equal(run.ship.air, run.ship.tank);
  if (carried > 0) assert.ok(run.banked > 0, 'a chart brought home paid nothing');
});

test('a safe move always leaves the air to get home', () => {
  const run = newRun(77);
  for (let i = 0; i < 30 && run.phase !== PHASE_OVER; i += 1) {
    const safe = moves(run).filter((m) => m.safe);
    if (safe.length === 0) break;
    const step = safe[safe.length - 1];
    sailTo(run, step.world);
    assert.ok(run.ship.air >= airHome(run.ship, homeDistance(run)) - 0.01, 'a safe move stranded the cutter');
  }
});

test('the commission is the clock: it always ends', () => {
  const run = newRun(44);
  let steps = 0;
  while (run.phase !== PHASE_OVER && steps < 5000) {
    const out = moves(run);
    if (out.length === 0) break;
    sailTo(run, out[0].world);
    scanHere(run);
    steps += 1;
  }
  assert.ok(daysLeft(run) >= 0);
  assert.ok(steps < 5000, 'the run never ended');
});
