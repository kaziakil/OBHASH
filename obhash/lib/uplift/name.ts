// The name on a shared page is made from the profile name. The learner picks a format and never types it here.

const TITLES = /^(md|mst|mr|mrs|ms|dr|prof)\.?$/i;

/** "Nadia Rahman" becomes "Nadia R.". Null when the profile name holds no usable name. */
export function nameWithInitial(full: string): string | null {
  if (/[@/\\<>]|\p{Nd}{3}/u.test(full)) return null; // an email, a link or a phone number, in the digits of any script
  const words = full.trim().split(/\s+/).filter(Boolean);
  const names = words.length > 1 ? words.filter((w) => !TITLES.test(w)) : words;
  const first = names[0]?.slice(0, 40);
  if (!first) return null;
  if (names.length === 1) return first;
  // By letter as people see it, so that a vowel sign stays with its consonant.
  const [initial] = new Intl.Segmenter().segment(names[names.length - 1]);
  return `${first} ${initial.segment.toUpperCase()}.`;
}
