import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChart, distanceHome, neighbours, worldCount } from '../game/src/chart.js';
import { findingCount, FINDING_CLASSES, FINDING_NAMES } from '../game/src/findings.js';
import { WORLD_KINDS } from '../game/src/worlds.js';
import { HAZARDS } from '../game/src/hazards.js';
import { REFITS } from '../game/src/refit.js';
import { breakdown, valueOf, chainMultiplier } from '../game/src/ledger.js';
import { EVENTS, fires } from '../game/src/events.js';
import { makeRandom } from '../game/src/random.js';
import { COMMISSION_DAYS, almanac, chooseEvent, settleDue, PHASE_EVENT, newRun, daysLeft, moves, sailTo, scanHere, landHere, homeDistance, PHASE_OVER, PHASE_PORT } from '../game/src/state.js';
import { airHome } from '../game/src/voyage.js';

test('the almanac line is true of the data it quotes', () => {
  const line = almanac(newRun(1));
  assert.match(line, new RegExp(`${WORLD_KINDS.length} kinds`));
  assert.match(line, new RegExp(`${findingCount()} findings in ${FINDING_CLASSES.length} classes`));
  assert.match(line, new RegExp(`${HAZARDS.length} hazards`));
  assert.match(line, new RegExp(`${REFITS.length} refits`));
  assert.match(line, new RegExp(`${COMMISSION_DAYS}-day commission`));
  assert.match(line, new RegExp(`${worldCount(buildChart(1))} worlds`));
});

test('every finding class has a full list of names, and every kind a face', () => {
  for (const cls of FINDING_CLASSES) {
    assert.equal(FINDING_NAMES[cls.id]?.length, 16, `${cls.id} has no full list of names`);
    assert.equal(new Set(FINDING_NAMES[cls.id]).size, 16, `${cls.id} repeats a name`);
  }
  for (const kind of WORLD_KINDS) {
    assert.ok(typeof kind.face === 'string' && kind.face.length > 0, `${kind.id} has no face`);
    assert.ok(kind.yield > 0 && kind.risk > 0, `${kind.id} has no yield or risk`);
  }
  assert.equal(new Set(WORLD_KINDS.map((k) => k.id)).size, WORLD_KINDS.length);
  assert.equal(new Set(REFITS.map((r) => r.id)).size, REFITS.length);
  assert.equal(new Set(HAZARDS.map((h) => h.id)).size, HAZARDS.length);
});

test('every hazard costs something and names its counter', () => {
  for (const hazard of HAZARDS) {
    const cost = (hazard.cost.air ?? 0) + (hazard.cost.days ?? 0) + (hazard.cost.hold ?? 0);
    assert.ok(cost > 0, `${hazard.id} costs nothing`);
    assert.ok(hazard.counter.length > 4, `${hazard.id} names no counter`);
  }
});

test('every refit changes the ship, and none is free', () => {
  for (const refit of REFITS) {
    const before = JSON.stringify(newShipFor());
    const ship = newShipFor();
    refit.apply(ship);
    assert.notEqual(JSON.stringify(ship), before, `${refit.id} changes nothing`);
    assert.ok(refit.cost > 0, `${refit.id} is free`);
  }
});

function newShipFor() {
  return { air: 100, tank: 100, airRate: 1, daysRate: 1, scanDepth: 1, roverSafety: 0, roverDepth: 0, holdLimit: 14, refits: [] };
}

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

test('every event offers three ways out, each costing or paying twice', () => {
  assert.equal(EVENTS.length, 12);
  for (const event of EVENTS) {
    assert.equal(event.options.length, 3, `${event.id} does not offer three ways out`);
    assert.ok(event.line.length > 10, `${event.id} has no line`);
    for (const option of event.options) {
      assert.ok(option.name.length > 3, `${event.id} has an unnamed option`);
      for (const side of [option.now, option.later]) {
        assert.ok(typeof side.kind === 'string' && side.line.length > 2, `${event.id}/${option.name} has an empty consequence`);
        if (side.kind !== 'none') assert.notEqual(side.amount, 0, `${event.id}/${option.name} promises nothing`);
      }
    }
    // No event may have three identical shapes: a choice with no trade-off is not a choice.
    const shapes = new Set(event.options.map((o) => `${o.now.kind}:${o.later.kind}`));
    assert.ok(shapes.size > 1, `${event.id} offers the same trade three times`);
  }
});

test('a later consequence is carried and then settled', () => {
  const run = newRun(4);
  run.phase = PHASE_EVENT;
  run.event = { ...EVENTS[2], title: 'T', options: EVENTS[2].options };
  const before = run.ship.air;
  chooseEvent(run, 1);                       // run it and hope: nothing now, -18 air in 6 days
  assert.equal(run.phase, 'chart');
  assert.equal(run.ship.air, before, 'the now was not free');
  assert.equal(run.pending.length, 1, 'nothing was written down');
  run.day += 7;
  settleDue(run);
  assert.equal(run.pending.length, 0, 'the debt was never settled');
  assert.ok(run.ship.air < before, 'the debt cost nothing');
  assert.equal(run.settled.length, 1);
});

test('a debt owed at the quay is settled alongside, not before', () => {
  const run = newRun(9);
  run.pending.push({ kind: 'value', amount: 5000, line: '+5,000 at the Hall', atPort: true, dueDay: null, from: 'test' });
  run.day += 40;
  settleDue(run);
  assert.equal(run.pending.length, 1, 'a quay debt fell due at sea');
  const first = moves(run)[0];
  sailTo(run, first.world);
  run.ship.air = 50;
  sailTo(run, run.chart.port);
  assert.equal(run.pending.length, 0, 'the quay debt was never settled');
  assert.ok(run.banked >= 5000, 'the quay debt paid nothing');
});

test('events fire more often the deeper she is', () => {
  const random = makeRandom(5);
  const shallow = { port: false, reach: 1 };
  const deep = { port: false, reach: 6 };
  let s = 0; let d = 0;
  for (let i = 0; i < 4000; i += 1) { if (fires(random, shallow)) s += 1; if (fires(random, deep)) d += 1; }
  assert.ok(d > s * 1.4, `deep ${d} is not meaningfully more than shallow ${s}`);
});
