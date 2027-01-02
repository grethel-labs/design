/** Shorter values are seen at a glance, and with less in common there is nothing to find. */
const [LONG, COMMON] = [16, 6];
/** Parts of a word, and halves of a sign that takes two places. */
const WORD = /[\p{L}\p{N}\p{M}\p{Cs}]/u;

/** How many letters two values share at the start and at the end, in whole words, so that the eye goes to
 * what is different. Nothing when that would not help. */
export function split(a: string, b: string): [number, number] | null {
  const shorter = Math.min(a.length, b.length);
  if (shorter < LONG || a === b) return null;
  let start = 0;
  while (start < shorter && a[start] === b[start]) start++;
  while (start > 0 && WORD.test(a[start - 1]!)) start--;
  let end = 0;
  while (end < shorter - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  while (end > 0 && WORD.test(a[a.length - end]!)) end--;
  return start + end < COMMON ? null : [start, end];
}
