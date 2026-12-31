// Values that follow the scroll: each track is a list of [position, value], and in between it glides from one to the next.
const ease = (t) => t * t * (3 - 2 * t);
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const mix = (a, b, t) => a + (b - a) * t;

/** How far a position is between two others: 0 before the first, 1 after the second, soft at both ends. */
export const between = (s, from, to) => ease(clamp((s - from) / (to - from)));

/** The value of a track at a position; a value is a number or a list of numbers. */
export function at(track, s) {
  if (s <= track[0][0]) return track[0][1];
  for (let n = 1; n < track.length; n += 1) {
    const [end, next] = track[n];
    if (s <= end) {
      const [start, last] = track[n - 1];
      const t = ease((s - start) / (end - start));
      return Array.isArray(last) ? last.map((v, i) => mix(v, next[i], t)) : mix(last, next, t);
    }
  }
  return track[track.length - 1][1];
}
