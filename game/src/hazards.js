// What the Reach does back. A hazard is rolled when the cutter scans or sets a rover down,
// at odds the world's kind decides; it costs air, days or part of the hold, and it always
// breaks the chain. Eight of them, each with the counter that makes it survivable.

/**
 * The eight hazards. `cost` is what it takes and how much, `counter` names the refit or the
 * habit that answers it, and `breaksChain` is true for all but the mildest.
 */
export const HAZARDS = [
  { id: 'dust',    name: 'Dust in the intakes',  cost: { air: 7 },        counter: 'Sealed Intakes cut it by half',     breaksChain: true,  line: 'the intakes clog and the scrubbers work the night through' },
  { id: 'squall',  name: 'Ion squall',           cost: { days: 5 },       counter: 'ride it out behind a moon',         breaksChain: true,  line: 'five days hove to, instruments blind' },
  { id: 'leak',    name: 'Slow leak',            cost: { air: 12 },       counter: 'Patch Stock gives half of it back',  breaksChain: true,  line: 'a seam opens somewhere aft and will not be found' },
  { id: 'drift',   name: 'Drift off bearing',    cost: { days: 3, air: 3 }, counter: 'Gyro Rig holds the heading',      breaksChain: false, line: 'the cutter wanders a long way off the pencil line' },
  { id: 'shear',   name: 'Rover shear',          cost: { hold: 1 },       counter: 'Rover Cradle keeps the crate shut',  breaksChain: true,  line: 'the rover goes over and a crate goes with it' },
  { id: 'glare',   name: 'Starglare',            cost: { days: 2 },       counter: 'Smoked Glass lets the scan finish',  breaksChain: false, line: 'nothing can be read off the plate until it passes' },
  { id: 'cold',    name: 'Deep cold',            cost: { air: 9, days: 2 }, counter: 'Stove Lagging holds the heat',    breaksChain: true,  line: 'the air plant labours and the water lines ice' },
  { id: 'echo',    name: 'False echo',           cost: { days: 4 },       counter: 'Second Plate checks the first',      breaksChain: true,  line: 'four days chasing a reading that was never there' },
  { id: 'flare',   name: 'Star flare',           cost: { air: 5, days: 3 }, counter: 'put the world between you and it', breaksChain: true,  line: 'the plate whites out and the hull ticks as it cools' },
  { id: 'seize',   name: 'Frozen gear',          cost: { air: 6, days: 2 }, counter: 'Stove Lagging keeps the lines warm', breaksChain: true, line: 'the winch will not turn until it is thawed a turn at a time' },
  { id: 'fog',     name: 'Fogged plate',         cost: { days: 3 },       counter: 'Wide Plate carries a spare',          breaksChain: false, line: 'three days of readings, every one of them a smear' },
  { id: 'debris',  name: 'Debris strike',        cost: { air: 10, hold: 1 }, counter: 'Rover Cradle holds the crates',   breaksChain: true,  line: 'something small and fast goes through the hold' },
];

/** Whether the Reach bites on this visit, at the kind's odds less what the refits bought. */
export function rolls(random, kind, ship) {
  return random() < Math.max(0.03, kind.risk - ship.roverSafety);
}

/** One hazard, with the deep reaches leaning toward the expensive ones. */
export function rollHazard(random, depth) {
  const weights = HAZARDS.map((h) => (costWeight(h) > 8 ? 0.7 + depth * 0.2 : 1.2));
  let total = 0;
  for (const w of weights) total += w;
  let roll = random() * total;
  for (let i = 0; i < HAZARDS.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return HAZARDS[i];
  }
  return HAZARDS[0];
}

function costWeight(hazard) {
  return (hazard.cost.air ?? 0) + (hazard.cost.days ?? 0) * 1.5 + (hazard.cost.hold ?? 0) * 10;
}
