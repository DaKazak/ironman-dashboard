const LEGACY_MAP: Record<string, string> = {
  '#38bdf8': '#EF233C',
  '#22d3ee': '#FF4D5A',
  '#f59e0b': '#E4E4E7',
  '#10b981': '#A1A1AA',
  '#a78bfa': '#B91C2B',
  '#fb7185': '#F87171',
};

const PALETTE = new Set(['#ef233c', '#e11d2e', '#dc143c', '#ffffff', '#e4e4e7', '#d4d4d8', '#a1a1aa', '#b91c2b', '#f87171', '#ff4d5a']);

/** Keeps avatar/chart colors inside the red / white / silver system, even for profiles created before the redesign. */
export function displayAvatarColor(color: string | null | undefined, partner = false): string {
  const c = (color || '').toLowerCase();
  if (LEGACY_MAP[c]) return LEGACY_MAP[c];
  if (PALETTE.has(c)) return color as string;
  return partner ? '#E4E4E7' : '#EF233C';
}
