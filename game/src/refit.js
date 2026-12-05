// What Candle Quay sells. Twelve refits, each one a plain number traded for another: a
// bigger tank against a slower ship, a deeper scan against the days it takes. A refit is
// bought with banked earnings only, so every one of them is a voyage that came home.

/** The twelve refits, with what each costs and what it changes. */
export const REFITS = [
  { id: 'tank',    name: 'Second Tank',    cost: 2600,  line: '+40 air, and the cutter sits 8% heavier',       apply: (s) => { s.tank += 40; s.air += 40; s.airRate *= 1.08; } },
  { id: 'intakes', name: 'Sealed Intakes', cost: 1800,  line: 'dust costs half, air draw up 3%',               apply: (s) => { s.roverSafety += 0.05; s.airRate *= 1.03; } },
  { id: 'patch',   name: 'Patch Stock',    cost: 1500,  line: 'a leak gives half of itself back',              apply: (s) => { s.patch = true; } },
  { id: 'gyro',    name: 'Gyro Rig',       cost: 2100,  line: 'holds the heading: days per unit down 10%',     apply: (s) => { s.daysRate *= 0.9; } },
  { id: 'cradle',  name: 'Rover Cradle',   cost: 2400,  line: 'the rover keeps its crate shut',                apply: (s) => { s.cradle = true; s.roverSafety += 0.04; } },
  { id: 'glass',   name: 'Smoked Glass',   cost: 1200,  line: 'a scan finishes through starglare',             apply: (s) => { s.roverSafety += 0.03; } },
  { id: 'lagging', name: 'Stove Lagging',  cost: 1900,  line: 'deep cold costs 4 air instead of 9',            apply: (s) => { s.lagging = true; } },
  { id: 'plate',   name: 'Second Plate',   cost: 2200,  line: 'a scan reads two findings where it read one',   apply: (s) => { s.scanDepth += 1; } },
  { id: 'log',     name: 'Longer Hold',    cost: 1700,  line: 'the hold takes 6 more crates',                  apply: (s) => { s.holdLimit += 6; } },
  { id: 'sails',   name: 'Trimmed Sails',  cost: 2800,  line: 'air per unit down 12%',                         apply: (s) => { s.airRate *= 0.88; } },
  { id: 'pilot',   name: "Pilot's Book",   cost: 2000,  line: 'every leg you have sailed costs 15% fewer days', apply: (s) => { s.daysRate *= 0.85; } },
  { id: 'bell',    name: 'Sounding Bell',  cost: 3200,  line: 'a scan on an unvisited arc starts the chain at 2', apply: (s) => { s.bell = true; } },
  { id: 'crate',   name: 'Spare Crates',   cost: 1400,  line: 'the hold takes 8 more crates',                 apply: (s) => { s.holdLimit += 8; } },
  { id: 'lamp',    name: 'Long Lamp',      cost: 2600,  line: 'the rover walks out one more finding a landing', apply: (s) => { s.roverDepth += 1; } },
  { id: 'keel',    name: 'Trimmed Keel',   cost: 2500,  line: 'air per unit down 9%',                         apply: (s) => { s.airRate *= 0.91; } },
  { id: 'ward',    name: 'Storm Ward',     cost: 2300,  line: 'the Reach bites 6% less often',                apply: (s) => { s.roverSafety += 0.06; } },
];

/** The three refits Candle Quay has in stock this call, cheapest first, none already fitted. */
export function offered(random, ship) {
  const open = REFITS.filter((r) => !ship.refits.includes(r.id));
  const out = [];
  const pool = open.slice();
  while (out.length < 3 && pool.length > 0) {
    out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return out.sort((a, b) => a.cost - b.cost);
}

/** Fit a refit to the ship and take its cost out of the bank. */
export function fit(ship, refit) {
  refit.apply(ship);
  ship.refits.push(refit.id);
}
