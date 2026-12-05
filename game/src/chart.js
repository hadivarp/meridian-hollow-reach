// The chart itself: the Hollow Reach drawn as six arcs of increasing depth around the home
// port at Candle Quay. Every world sits on one arc, and a leg joins two worlds the cutter
// can sail between. Distance along a leg is what the voyage spends air and days on, so the
// shape of this chart is the shape of every decision in the game.

import { between, makeRandom, pick, shuffled } from './random.js';
import { findingsHeld, kindsForDepth, kindOf } from './worlds.js';

export const REACH_COUNT = 6;
/** The arcs' radii in chart units, Candle Quay at the origin. */
export const REACH_RADIUS = [0, 148, 256, 360, 462, 560, 652];
/**
 * The sheet is wider than it is tall, so the Reach is drawn as a flattened fan opening to
 * the east: every arc is an ellipse this much wider than it is high. The drawing uses the
 * same two numbers, so the arcs and the worlds on them can never disagree.
 */
export const FAN_WIDE = 1.60;
export const FAN_FLAT = 0.60;
/** How far around the fan opens at each arc, in radians: the deep arcs are narrower. */
export function fanSpread(depth) {
  return (0.42 - depth * 0.009) * Math.PI;
}

/** The names each reach is known by, nearest first. */
export const REACH_NAMES = ['Candle Quay', 'The Shallows', 'Tallow Bank', 'The Long Dark', 'Spindrift', 'The Hollow', 'Last Light'];

const WORLD_FIRST = ['Ban', 'Cal', 'Dar', 'Esk', 'Fen', 'Gar', 'Hal', 'Ild', 'Jor', 'Kel', 'Lun', 'Mor', 'Nis', 'Orm', 'Pel', 'Qur', 'Ras', 'Sev', 'Tor', 'Ulm', 'Vel', 'Wren', 'Yarr', 'Zel'];
const WORLD_LAST = ['hollow', 'mere', 'rake', 'stone', 'drift', 'wick', 'fall', 'reach', 'gate', 'bar', 'crest', 'deep', 'span', 'shoal', 'light', 'hook'];

/** A world's name, e.g. "Kel Drift". Never repeated on one chart. */
function worldName(random, taken) {
  for (let tries = 0; tries < 64; tries += 1) {
    const name = `${pick(random, WORLD_FIRST)} ${pick(random, WORLD_LAST)}`;
    if (!taken.has(name)) { taken.add(name); return name; }
  }
  const fallback = `Sounding ${taken.size + 1}`;
  taken.add(fallback);
  return fallback;
}

/**
 * How many worlds sit on the arc at this depth. An outer arc is far longer than an inner one,
 * so it carries more of them and the chart stays evenly spread instead of bunching at the quay.
 */
function worldsInReach(depth) {
  return [0, 5, 7, 9, 11, 12, 13][depth] ?? 8;
}

/**
 * Build the whole chart for a seed: Candle Quay, then six arcs of worlds, then the legs
 * between them. Returns `{ port, worlds, legs, byReach }`, every world carrying its chart
 * position, its kind, and how many findings it still holds.
 */
export function buildChart(seed) {
  const random = makeRandom(seed * 2654435761);
  const taken = new Set();
  const port = { id: 0, name: 'Candle Quay', reach: 0, kind: kindOf('salt'), port: true, x: 0, y: 0, held: 0, scanned: true, landed: false, found: [] };
  const worlds = [port];
  const byReach = [[port]];

  for (let depth = 1; depth <= REACH_COUNT; depth += 1) {
    const count = worldsInReach(depth);
    const kinds = kindsForDepth(depth);
    const radius = REACH_RADIUS[depth];
    const spread = fanSpread(depth);
    const row = [];
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const angle = (t - 0.5) * spread;
      const jitter = (random() - 0.5) * 20;
      const kind = pickKind(random, kinds, depth);
      const world = {
        id: worlds.length,
        name: worldName(random, taken),
        reach: depth,
        kind,
        port: false,
        x: Math.cos(angle) * (radius + jitter) * FAN_WIDE,
        y: Math.sin(angle) * (radius + jitter) * FAN_FLAT,
        seed: between(random, 1, 1e6),
        held: findingsHeld(kind, depth),
        scanned: false,
        landed: false,
        found: [],
      };
      row.push(world);
      worlds.push(world);
    }
    row.sort((a, b) => a.y - b.y);
    byReach.push(row);
  }

  return { port, worlds, legs: buildLegs(byReach), byReach };
}

/** One kind for a world, with the deep reaches weighted toward the strange. */
function pickKind(random, kinds, depth) {
  const weights = kinds.map((k) => (k.yield >= 2 ? 0.6 + depth * 0.22 : 1));
  let total = 0;
  for (const w of weights) total += w;
  let roll = random() * total;
  for (let i = 0; i < kinds.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return kinds[i];
  }
  return kinds[0];
}

/**
 * The legs. Each world joins the two or three nearest worlds on the next arc out, so the
 * chart is a web that always leads onward and always leads home.
 */
function buildLegs(byReach) {
  const legs = [];
  const seen = new Set();
  const join = (a, b) => {
    const key = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    legs.push({ a: a.id, b: b.id, length: Math.hypot(a.x - b.x, a.y - b.y) });
  };
  for (let depth = 0; depth < byReach.length - 1; depth += 1) {
    const here = byReach[depth];
    const next = byReach[depth + 1];
    for (const world of here) {
      const nearest = next.slice().sort((p, q) => Math.hypot(world.x - p.x, world.y - p.y) - Math.hypot(world.x - q.x, world.y - q.y));
      const links = depth === 0 ? next.length : Math.min(3, nearest.length);
      for (let i = 0; i < links; i += 1) join(world, nearest[i]);
    }
    // Every world on the outer arc must be reachable, even the ones nobody pointed at.
    for (const world of next) {
      if (legs.some((l) => l.a === world.id || l.b === world.id)) continue;
      const nearest = here.slice().sort((p, q) => Math.hypot(world.x - p.x, world.y - p.y) - Math.hypot(world.x - q.x, world.y - q.y));
      join(nearest[0], world);
    }
  }
  return legs;
}

/** Every world one leg away from `id`. */
export function neighbours(chart, id) {
  const out = [];
  for (const leg of chart.legs) {
    if (leg.a === id) out.push({ world: chart.worlds[leg.b], length: leg.length });
    else if (leg.b === id) out.push({ world: chart.worlds[leg.a], length: leg.length });
  }
  return out.sort((p, q) => p.world.reach - q.world.reach || p.world.y - q.world.y);
}

/** The shortest number of chart units from `id` back to Candle Quay, by legs. */
export function distanceHome(chart, id) {
  const best = new Array(chart.worlds.length).fill(Infinity);
  best[id] = 0;
  const queue = [id];
  while (queue.length > 0) {
    queue.sort((a, b) => best[a] - best[b]);
    const here = queue.shift();
    for (const step of neighbours(chart, here)) {
      const next = best[here] + step.length;
      if (next < best[step.world.id] - 0.001) {
        best[step.world.id] = next;
        queue.push(step.world.id);
      }
    }
  }
  return best[0];
}

/** How many worlds the chart holds, port aside: the almanac line quotes it. */
export function worldCount(chart) {
  return chart.worlds.length - 1;
}

export { shuffled };
