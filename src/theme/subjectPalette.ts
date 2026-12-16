/** Colour per subject (initials tile, calendar bar). Picked deterministically by key. */
const SUBJECT_COLORS = [
  { bg: '#ECE9FB', fg: '#6E5BD8' },
  { bg: '#E4EFFD', fg: '#2F80ED' },
  { bg: '#E3F4EA', fg: '#2E9E5B' },
  { bg: '#FCEBE1', fg: '#E2672A' },
  { bg: '#FDF3D9', fg: '#B07B00' },
  { bg: '#FBE5F1', fg: '#C2387F' },
] as const;

export function subjectColor(key: string) {
  let hash = 0;

  for (let i = 0; i < key.length; i++) {
    // eslint-disable-next-line no-bitwise -- keep hash in 32-bit int range
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return SUBJECT_COLORS[Math.abs(hash) % SUBJECT_COLORS.length];
}
