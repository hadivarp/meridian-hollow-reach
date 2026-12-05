// Air and days, the two things a voyage spends. Air runs out per voyage and is bought back
// at Candle Quay; days run out once, across the whole commission. Every leg costs both, so
// the only question the game ever asks is whether one more arc out is worth the way back.

/** Air spent per chart unit sailed, before any refit. */
export const AIR_PER_UNIT = 0.052;
/** Days spent per chart unit sailed. */
export const DAYS_PER_UNIT = 0.034;
/** What a scan and a rover landing cost, in air and in days. */
export const SCAN_COST = { air: 1, days: 2 };
export const LAND_COST = { air: 6, days: 3 };
/** The commission: the days the Cartographers' Hall pays for, across every voyage. */
export const COMMISSION_DAYS = 140;
/** The air a full tank holds, before any refit. */
export const TANK = 124;

/** What sailing a leg of `length` costs this ship. */
export function legCost(ship, length) {
  return {
    air: length * AIR_PER_UNIT * ship.airRate,
    days: length * DAYS_PER_UNIT * ship.daysRate,
  };
}

/** Air this ship needs to reach Candle Quay from `distance` chart units out, with nothing to spare. */
export function airHome(ship, distance) {
  return distance * AIR_PER_UNIT * ship.airRate;
}

/**
 * Whether the cutter can sail a leg and still have the air to get home from the far end.
 * `homeFromFar` is the shortest way home from where the leg lands.
 */
export function canCommit(ship, length, homeFromFar) {
  const cost = legCost(ship, length);
  return ship.air - cost.air >= airHome(ship, homeFromFar) - 0.0001;
}

/** The margin, in air, left over after sailing a leg and then sailing home. */
export function marginAfter(ship, length, homeFromFar) {
  return ship.air - legCost(ship, length).air - airHome(ship, homeFromFar);
}

/** A fresh cutter at Candle Quay. */
export function newShip() {
  return { air: TANK, tank: TANK, airRate: 1, daysRate: 1, scanDepth: 1, roverSafety: 0, roverDepth: 0, holdLimit: 14, refits: [] };
}
