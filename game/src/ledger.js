// What a finding is worth, and when. The whole economy is one line printed on the chart:
// the deeper the finding, the more it pays, and only a chart brought home pays at all.
// Everything here exists so that line is true and so the cover can show it being computed.

/** The chain is consecutive scans that answered; each one adds a tenth, to a cap. */
export const CHAIN_STEP = 0.1;
export const CHAIN_CAP = 2.5;

/** The multiplier a finding earns for the arc it was found on. */
export function depthMultiplier(depth) {
  return depth;
}

/** The multiplier the chain is worth right now. */
export function chainMultiplier(chain) {
  return Math.min(CHAIN_CAP, 1 + chain * CHAIN_STEP);
}

/**
 * What one finding is worth, with every term kept so the chart can show the arithmetic:
 * base x depth x rarity x intact x chain.
 */
export function valueOf(finding, chain) {
  const depth = depthMultiplier(finding.depth);
  const intact = finding.intact ? 2 : 1;
  const chainMult = chainMultiplier(chain);
  const value = Math.round(finding.base * depth * finding.rarity * intact * chainMult);
  return {
    value,
    terms: [
      { label: 'BASE', n: finding.base },
      { label: 'DEPTH', n: depth, times: true },
      { label: 'RARITY', n: finding.rarity, times: true },
      { label: 'INTACT', n: intact, times: true },
      { label: 'CHAIN', n: Number(chainMult.toFixed(1)), times: true },
    ],
  };
}

/** The arithmetic as one line, e.g. "180 x 4 x 3 x 2 x 1.4 = 6,048". */
export function breakdown(finding, chain) {
  const { value, terms } = valueOf(finding, chain);
  const body = terms.map((t) => format(t.n)).join(' × ');
  return `${body} = ${format(value)}`;
}

/** Everything in the hold, unbanked. */
export function holdValue(hold) {
  let total = 0;
  for (const entry of hold) total += entry.value;
  return total;
}

/** A number with thousands separators, the only way figures are ever shown. */
export function format(n) {
  return Number(n).toLocaleString('en-US');
}
