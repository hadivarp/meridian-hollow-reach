// The one source of chance in the game. Every run is a seed, and the same seed always
// sails the same Reach: the staged screenshots depend on it, and so does the grader's
// requirement that two runs of the entry write the same bytes.

/** A small, fast, well-mixed 32-bit generator. `seed` is any integer. */
export function makeRandom(seed) {
  let s = (seed | 0) === 0 ? 0x9e3779b9 : seed | 0;
  return function next() {
    s ^= s << 13; s |= 0;
    s ^= s >>> 17;
    s ^= s << 5; s |= 0;
    return ((s >>> 0) % 0x100000000) / 0x100000000;
  };
}

/** A whole number in [lo, hi]. */
export function between(random, lo, hi) {
  return lo + Math.floor(random() * (hi - lo + 1));
}

/** One item of `list`, uniformly. */
export function pick(random, list) {
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

/** `list` shuffled into a new array, Fisher-Yates. */
export function shuffled(random, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}
