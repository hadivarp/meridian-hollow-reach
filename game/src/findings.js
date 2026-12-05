// What a scan can answer with. A finding has a class, which decides what it is worth and
// what it changes about the rest of the voyage, and a name drawn from that class's list:
// 128 named findings across 8 classes. A finding's worth is never the whole story — the
// ledger multiplies it by how deep it was found and whether the chain held.

/**
 * The eight classes a finding can belong to. `base` is its worth before depth, `rarity`
 * is the multiplier the ledger applies, `weight` is how often the class comes up, and
 * `effect` names what it changes: nothing, air back, days back, or a route revealed.
 */
export const FINDING_CLASSES = [
  { id: 'mineral',  label: 'Mineral',    base: 180, rarity: 1, weight: 26, effect: 'none',  ink: '#9a7846' },
  { id: 'water',    label: 'Water',      base: 220, rarity: 1, weight: 18, effect: 'air',   ink: '#3f7fa6' },
  { id: 'lifesign', label: 'Life sign',  base: 420, rarity: 2, weight: 14, effect: 'none',  ink: '#4a7a3a' },
  { id: 'ruin',     label: 'Ruin',       base: 560, rarity: 3, weight: 10, effect: 'route', ink: '#8a6f3a' },
  { id: 'wreck',    label: 'Wreck',      base: 640, rarity: 3, weight: 8,  effect: 'air',   ink: '#6b6b72' },
  { id: 'chart',    label: 'Old chart',  base: 500, rarity: 2, weight: 10, effect: 'route', ink: '#2f6f6a' },
  { id: 'signal',   label: 'Signal',     base: 780, rarity: 4, weight: 8,  effect: 'days',  ink: '#4c5a86' },
  { id: 'relic',    label: 'Relic',      base: 1200, rarity: 5, weight: 6, effect: 'none',  ink: '#8a3f6f' },
  { id: 'core',     label: 'Core sample',base: 300, rarity: 2, weight: 12, effect: 'none',  ink: '#4a4440' },
  { id: 'beaconlog',label: 'Beacon log', base: 900, rarity: 4, weight: 5,  effect: 'route', ink: '#2f6f8a' },
];

/** The named findings of each class, in the order the survey log numbers them. */
export const FINDING_NAMES = {
  mineral: ['iron seam', 'copper bloom', 'salt column', 'basalt shelf', 'nickel vein', 'quartz drift', 'sulphur crust', 'carbon pocket', 'ore nodules', 'tin scatter', 'lead shelf', 'cobalt band', 'zinc flower', 'silver thread', 'gold fleck', 'platinum grain'],
  water: ['clean ice', 'brine pocket', 'vapour plume', 'meltwater lake', 'frost cap', 'sub-crust sea', 'geyser field', 'rime shelf', 'cold spring', 'ice cavern', 'slush basin', 'steam vent', 'hail plain', 'glacier tongue', 'tidal pool', 'deep aquifer'],
  lifesign: ['lichen mat', 'spore cloud', 'tube forest', 'glow bloom', 'shell bed', 'reed flat', 'moss terrace', 'burrow field', 'coral spine', 'drift weed', 'feather husk', 'egg cluster', 'root network', 'hive shell', 'pollen fall', 'stalk grove'],
  ruin: ['stone road', 'cut terrace', 'sunk doorway', 'standing mast', 'tally wall', 'dry cistern', 'broken span', 'carved stair', 'sealed vault', 'bone yard', 'kiln circle', 'mile marker', 'quay stone', 'watch post', 'buried hall', 'cairn line'],
  wreck: ['hull plate', 'snapped spar', 'cold reactor', 'lifeboat shell', 'sail ribbon', 'cargo spill', 'bent keel', 'crew locker', 'burst tank', 'rudder arm', 'mast collar', 'ration crate', 'tool chest', 'anchor chain', 'brass fitting', 'drive cone'],
  chart: ['torn vellum', 'bearing stone', 'sounding log', 'star table', 'route scratch', 'pilot book', 'depth chain', 'compass rose', 'margin note', 'folded quire', 'tide table', 'passage mark', 'wind rose', 'league count', 'landfall note', 'cut index'],
  signal: ['slow pulse', 'carrier hum', 'counting tone', 'mirror flash', 'burst and wait', 'drifting chord', 'two-note call', 'rising scale', 'echo of us', 'long silence', 'tapped rhythm', 'pressure knock', 'keyed whistle', 'one word, twice', 'answering ping', 'unlit beacon'],
  relic: ['the still lamp', 'the unworn key', 'the folded map', 'the warm stone', 'the open ledger', 'the sealed jar', 'the third hand', 'the quiet bell', 'the long needle', 'the borrowed name', 'the counted coin', 'the kept promise', 'the last bearing', 'the turned page', 'the shared clock', 'the empty frame'],
  core: ['banded basalt', 'ash layer', 'shocked quartz', 'old seabed', 'iron band', 'clay seam', 'tuff ring', 'folded strata', 'impact glass', 'buried frost', 'pollen bed', 'magnetic flip', 'dust varve', 'salt crust', 'peat lens', 'bedrock floor'],
  beaconlog: ['a count of days', 'a name, repeated', 'a course, abandoned', 'a tally of ships', 'a warning, unread', 'a last position', 'a watch roster', 'a fuel account', 'a sealed order', 'a weather note', 'a crew list', 'a bearing to nowhere', 'a signal schedule', 'a handover note', 'an unsent reply', 'the final entry'],
};

const TOTAL_WEIGHT = FINDING_CLASSES.reduce((sum, c) => sum + c.weight, 0);

/** Every named finding in the game: 8 classes of 16. */
export function findingCount() {
  return FINDING_CLASSES.reduce((sum, c) => sum + FINDING_NAMES[c.id].length, 0);
}

/** The class a scan turns up, weighted, with deep reaches leaning toward the rare classes. */
export function rollClass(random, depth) {
  const lean = Math.min(2.4, 1 + depth * 0.26);
  let total = 0;
  const weights = FINDING_CLASSES.map((c) => {
    const w = c.weight * (c.rarity >= 3 ? lean : 1 / lean);
    total += w;
    return w;
  });
  let roll = random() * total;
  for (let i = 0; i < FINDING_CLASSES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return FINDING_CLASSES[i];
  }
  return FINDING_CLASSES[0];
}

/** One finding: its class, its name, and the world and reach it came from. */
export function rollFinding(random, depth, world) {
  const cls = rollClass(random, depth);
  const names = FINDING_NAMES[cls.id];
  const name = names[Math.floor(random() * names.length)];
  return { cls: cls.id, label: cls.label, name, base: cls.base, rarity: cls.rarity, effect: cls.effect, ink: cls.ink, depth, world: world.name, intact: random() < 0.34 };
}

/** The share of the table each class holds, for the almanac line on the chart. */
export function classShare(cls) {
  return cls.weight / TOTAL_WEIGHT;
}
