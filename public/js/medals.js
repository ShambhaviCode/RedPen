// Badges for things you really did. Each one is engraved like the corner of a banknote, from its own numbers.
export const MEDALS = [
  { id: 'first', name: 'First check', how: 'Check one bill of your own', waves: 9, icon: '<path d="M8 4h16v24l-3-2-2.5 2-2.5-2-2.5 2-2.5-2L8 28zM12 10h8M12 15h5"/>' },
  { id: 'back', name: 'Money back', how: 'Get a refund, or keep money off a bill', waves: 12, icon: '<path d="M26 12H10a5 5 0 0 0 0 10h12M14 6l-6 6 6 6"/>' },
  { id: 'payday', name: 'Paid yourself first', how: 'Make a payday plan', waves: 8, icon: '<path d="M6 9h20v17H6zM6 14h20M11 6v5M21 6v5M12 20l3 3 6-6"/>' },
  { id: 'wait', name: 'Slept on it', how: 'Let something go in “Wait a day”', waves: 14, icon: '<path d="M25 19A10 10 0 1 1 13 7a8 8 0 0 0 12 12z"/>' },
  { id: 'limit', name: 'Line drawn', how: 'Set a monthly limit', waves: 10, icon: '<path d="M6 22a10 10 0 0 1 20 0M16 22l5-7M6 26h20"/>' },
  { id: 'subs', name: 'Clean cut', how: 'Mark a subscription to cancel', waves: 7, icon: '<circle cx="9" cy="10" r="3.5"/><circle cx="9" cy="22" r="3.5"/><path d="M12 12l14 9M12 20l14-9"/>' },
  { id: 'practice', name: 'Held firm', how: 'Win a practice refund call', waves: 11, icon: '<path d="M10 5l4 6-3 3c1 3 4 6 7 7l3-3 6 4c0 3-2 5-5 5C13 26 6 19 5 10c0-3 2-5 5-5z"/>' },
  { id: 'eye', name: 'Sharp eye', how: 'Catch every extra in the game with no wrong tap', waves: 16, icon: '<path d="M4 16s4.5-8 12-8 12 8 12 8-4.5 8-12 8S4 16 4 16z"/><circle cx="16" cy="16" r="3.6"/>' },
  { id: 'test', name: 'Top marks', how: 'Get 14 or more in the money test', waves: 13, icon: '<path d="M6 17l7 7L26 8"/>' },
  { id: 'safe', name: 'Hard to fool', how: 'Get both safety questions right', waves: 6, icon: '<path d="M16 4l10 4v8c0 6-4 10-10 12C10 26 6 22 6 16V8zM12 16l3 3 5-6"/>' },
  { id: 'pledge', name: 'Word given', how: 'Sign your promise', waves: 15, icon: '<path d="M5 24c4-10 7-15 9-13s-5 11-2 11 5-8 7-7-2 6 0 6 3-3 8-4M5 28h22"/>' },
  { id: 'week', name: 'Seven days', how: 'Keep your promise for seven days', waves: 5, icon: '<path d="M7 7v18M12 7v18M17 7v18M22 7v18M4 22L26 9"/>' },
];

/** What somebody has done so far, down to the ids of the badges it earns. */
export function earned(s) {
  return MEDALS.map((m) => m.id).filter((id) => ({
    first: s.checked > 0, back: s.saved > 0, payday: s.planned, wait: s.skipped > 0, limit: s.limit, subs: s.cut > 0, practice: s.won,
    eye: s.perfect, test: s.best >= 14, safe: s.safe, pledge: s.pledged, week: s.kept >= 7,
  }[id]));
}

const ring = (from, to, waves, lines) => {
  const mid = (from + to) / 2, swing = (to - from) / 2, steps = waves * 12;
  return Array.from({ length: lines }, (_, l) => {
    const shift = (l / lines) * Math.PI * 2, lean = Math.cos(shift / 2);
    return `M${Array.from({ length: steps }, (_, i) => { const a = (i / steps) * Math.PI * 2, r = mid + swing * lean * Math.sin(waves * a + shift); return `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`; }).join('L')}Z`;
  }).join('');
};
/** The badge as a drawing. The same numbers always give the same pattern. */
export const engraved = (m) => `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="face" cx="60" cy="60" r="56"/><path class="lines" d="${ring(33, 56, m.waves, 7)}"/><circle class="heart" cx="60" cy="60" r="29"/><g class="icon" transform="translate(40.8 40.8) scale(1.2)">${m.icon}</g></svg>`;

// ---- The pledge ----
export const PLEDGES = [
  'I promise to wait a day before I buy something I didn’t plan.',
  'I promise to save first on payday, and spend after.',
  'I promise to read every line of a bill before I pay it.',
  'I promise never to share a code or a PIN.',
  'I promise to cancel what I don’t use.',
];
/** Days kept, each once, oldest first. */
export const keepDay = (days, day) => [...new Set([...(Array.isArray(days) ? days : []), day])].filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().slice(-400);
