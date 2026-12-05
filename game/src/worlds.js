// What a world in the Hollow Reach can be. Fourteen kinds, each drawn differently and each
// answering a scan differently: the kind decides the colour of its disc, the pattern on its
// face, whether it carries a ring, moons or an atmosphere, how rich its findings run and
// whether the rover can set down on it at all.

/**
 * The fourteen world kinds. `yield` scales what a scan is worth, `landable` says whether a
 * rover can set down, `risk` is the chance per visit that the Reach bites back.
 */
export const WORLD_KINDS = [
  { id: 'ember',    name: 'Ember World',      ink: '#c0502f', wash: '#e8a17c', face: 'cracks',   atmos: false, ring: false, moons: 0, yield: 1.0, landable: true,  risk: 0.18, blurb: 'cooling lava fields, still bright at the seams' },
  { id: 'ice',      name: 'Ice World',        ink: '#3f7fa6', wash: '#bfe0ee', face: 'floes',    atmos: false, ring: false, moons: 1, yield: 1.1, landable: true,  risk: 0.12, blurb: 'a crust of old water over a dark ocean' },
  { id: 'dust',     name: 'Dust World',       ink: '#9a7846', wash: '#dcc191', face: 'dunes',    atmos: true,  ring: false, moons: 0, yield: 0.8, landable: true,  risk: 0.08, blurb: 'wind that never settles and never stops' },
  { id: 'ocean',    name: 'Ocean World',      ink: '#2f6f6a', wash: '#8fc9bf', face: 'swell',    atmos: true,  ring: false, moons: 2, yield: 1.3, landable: false, risk: 0.14, blurb: 'no shore anywhere on it' },
  { id: 'forest',   name: 'Greenworld',       ink: '#4a7a3a', wash: '#a8c98a', face: 'canopy',   atmos: true,  ring: false, moons: 1, yield: 1.5, landable: true,  risk: 0.16, blurb: 'green, and nobody knows yet what made it so' },
  { id: 'gas',      name: 'Gas Giant',        ink: '#a8742f', wash: '#e2bb81', face: 'bands',    atmos: true,  ring: true,  moons: 3, yield: 1.2, landable: false, risk: 0.20, blurb: 'bands that turn against each other' },
  { id: 'ringed',   name: 'Ringed Giant',     ink: '#7a6aa8', wash: '#c3b8e2', face: 'bands',    atmos: true,  ring: true,  moons: 2, yield: 1.4, landable: false, risk: 0.22, blurb: 'a ring of ice shepherded by two small moons' },
  { id: 'iron',     name: 'Iron World',       ink: '#6b6b72', wash: '#b4b4bc', face: 'craters',  atmos: false, ring: false, moons: 0, yield: 1.1, landable: true,  risk: 0.10, blurb: 'a stripped core, all metal and no sky' },
  { id: 'salt',     name: 'Salt Flat',        ink: '#9b8aa0', wash: '#e3d8e6', face: 'flats',    atmos: false, ring: false, moons: 0, yield: 0.9, landable: true,  risk: 0.09, blurb: 'an ocean that left, and left its floor behind' },
  { id: 'storm',    name: 'Storm World',      ink: '#4c5a86', wash: '#9aa8cf', face: 'spiral',   atmos: true,  ring: false, moons: 1, yield: 1.6, landable: false, risk: 0.28, blurb: 'one storm, and it has never stopped' },
  { id: 'glass',    name: 'Glass World',      ink: '#3f8a8a', wash: '#a6dede', face: 'shards',   atmos: false, ring: false, moons: 0, yield: 1.7, landable: true,  risk: 0.24, blurb: 'struck once, long ago, and it rang' },
  { id: 'ash',      name: 'Ash World',        ink: '#5d5550', wash: '#a89f98', face: 'plumes',   atmos: true,  ring: false, moons: 0, yield: 1.2, landable: true,  risk: 0.19, blurb: 'still venting, a hand-span of ash a year' },
  { id: 'derelict', name: 'Derelict',         ink: '#8a6f3a', wash: '#d6bd86', face: 'hull',     atmos: false, ring: false, moons: 0, yield: 2.4, landable: true,  risk: 0.34, blurb: 'somebody else came this far, once' },
  { id: 'anomaly',  name: 'Anomaly',          ink: '#8a3f6f', wash: '#d9a5c6', face: 'fold',     atmos: false, ring: false, moons: 0, yield: 3.0, landable: false, risk: 0.40, blurb: 'the instruments disagree with each other about it' },
  { id: 'carbon',   name: 'Carbon World',     ink: '#4a4440', wash: '#9a918a', face: 'soot',     atmos: true,  ring: false, moons: 0, yield: 1.0, landable: true,  risk: 0.11, blurb: 'soot plains that take a footprint and keep it' },
  { id: 'tide',     name: 'Tide-Locked World',ink: '#a85f3a', wash: '#dcb08a', face: 'terminator', atmos: true, ring: false, moons: 0, yield: 1.3, landable: true,  risk: 0.15, blurb: 'one face burning, one frozen, and a ring of weather between' },
  { id: 'shard',    name: 'Shattered Moon',   ink: '#6a6f7a', wash: '#b8bec8', face: 'broken',   atmos: false, ring: true,  moons: 0, yield: 1.5, landable: false, risk: 0.26, blurb: 'it came apart and has not finished falling' },
  { id: 'beacon',   name: 'Beacon',           ink: '#2f6f8a', wash: '#a5cfe2', face: 'beam',     atmos: false, ring: false, moons: 1, yield: 2.0, landable: true,  risk: 0.30, blurb: 'still lit, and still counting, for nobody' },
];

const BY_ID = new Map(WORLD_KINDS.map((k) => [k.id, k]));

/** The kind record for an id, or the Dust World if the id is unknown. */
export function kindOf(id) {
  return BY_ID.get(id) ?? BY_ID.get('dust');
}

/** The kinds that may appear in a reach this deep: the strange ones only out past reach 3. */
export function kindsForDepth(depth) {
  return WORLD_KINDS.filter((k) => {
    if (k.id === 'anomaly') return depth >= 5;
    if (k.id === 'beacon') return depth >= 4;
    if (k.id === 'derelict' || k.id === 'shard') return depth >= 3;
    if (k.id === 'glass' || k.id === 'storm' || k.id === 'tide') return depth >= 2;
    return true;
  });
}

/** How many findings a world of this kind holds at this depth, before any refit. */
export function findingsHeld(kind, depth) {
  return Math.max(1, Math.round((1.4 + depth * 0.45) * kind.yield));
}
