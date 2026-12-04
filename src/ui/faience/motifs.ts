import { FAIENCE, NUANCES } from './palette';

/** Dessins peints sur les carreaux : tout est tracé au bleu de faïence, sans image ni dégradé coûteux. */

const B = FAIENCE.bleu;
const F = NUANCES.bleuFonce;
const W = FAIENCE.email;
const J = FAIENCE.jaune;
const R = FAIENCE.rouge;

/** Le phare de la fresque (120 × 260). La lanterne est en (60, 60) : le faisceau part de là. */
export const LANTERNE = { x: 60, y: 60, largeur: 120, hauteur: 260 } as const;

export function phareSvg(): string {
  return `<svg viewBox="0 0 ${LANTERNE.largeur} ${LANTERNE.hauteur}" aria-hidden="true" focusable="false">
  <path d="M2 260 Q14 222 40 218 H82 Q108 224 118 260 Z" fill="${W}" stroke="${F}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M24 246 q10 -8 20 0 M70 240 q12 -9 24 0" fill="none" stroke="${B}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M38 222 L46 82 H74 L82 222 Z" fill="${W}" stroke="${F}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M39.6 194 L41.3 164 H78.7 L80.4 194 Z M43 134 L44.7 104 H75.3 L77 134 Z" fill="${R}"/>
  <rect x="54" y="196" width="12" height="24" rx="6" fill="${F}"/>
  <rect x="55.5" y="142" width="9" height="13" rx="4.5" fill="${B}"/>
  <rect x="38" y="74" width="44" height="9" rx="2" fill="${F}"/>
  <path d="M40 74 V64 M80 74 V64 M40 66 H80" fill="none" stroke="${F}" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="47" y="46" width="26" height="28" rx="2" fill="${J}" stroke="${F}" stroke-width="3"/>
  <path d="M60 46 V74" stroke="${F}" stroke-width="2"/>
  <path d="M42 46 Q60 18 78 46 Z" fill="${R}" stroke="${F}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M60 28 V18" stroke="${F}" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="16" r="3.5" fill="${J}" stroke="${F}" stroke-width="2"/>
</svg>`;
}

/** Ciel et mer de la fresque : nuages, goéland, voilier, bouée, vagues en écailles. */
export function fresqueSvg(): string {
  const ecailles = (y: number, dx: number) =>
    Array.from({ length: 12 }, (_, i) => `<path d="M${i * 40 + dx - 40} ${y} a20 20 0 0 1 40 0" />`).join('');
  return `<svg class="fresque-decor" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <g class="nuages" fill="${W}" stroke="${F}" stroke-width="2.5" stroke-linejoin="round">
    <path d="M38 78 q-18 0 -18 -14 q0 -13 15 -13 q4 -16 22 -14 q14 -12 28 2 q18 -2 20 14 q14 2 12 14 q-2 11 -16 11 Z"/>
    <path d="M86 168 q-13 0 -13 -10 q0 -9 11 -9 q3 -11 16 -10 q11 -8 21 2 q12 0 13 10 q9 2 8 9 q-1 8 -11 8 Z"/>
  </g>
  <path d="M112 112 q10 -12 22 -4 q10 -10 22 0 q-12 -3 -21 8 q-9 -9 -23 -4 Z" fill="${W}" stroke="${F}" stroke-width="2" stroke-linejoin="round"/>
  <g fill="${B}" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".95">${ecailles(262, 20)}${ecailles(282, 0)}${ecailles(302, 20)}</g>
  <g stroke="${F}" stroke-width="2.5" stroke-linejoin="round">
    <path d="M70 238 L74 196 L98 236 Z" fill="${W}"/><path d="M70 238 L66 206 L50 236 Z" fill="${J}"/>
    <path d="M42 242 H104 L96 256 H52 Z" fill="${R}"/>
  </g>
  <g stroke="${F}" stroke-width="2.5"><circle cx="176" cy="262" r="12" fill="${W}"/><path d="M165.6 256 a12 12 0 0 1 20.8 0 Z" fill="${R}"/><path d="M176 250 V238" stroke-linecap="round"/><circle cx="176" cy="236" r="3" fill="${J}"/></g>
</svg>`;
}

export type Motif = 'coquillage' | 'etoile' | 'ancre' | 'vague' | 'goutte';
export const MOTIFS: readonly Motif[] = ['coquillage', 'etoile', 'ancre', 'vague', 'goutte'];

const TRAITS: Record<Motif, string> = {
  coquillage: `<path d="M26 39 C10 37 9 18 26 13 C43 18 42 37 26 39 Z" fill="${W}"/><path d="M26 39 V15 M26 39 L15 21 M26 39 L37 21 M26 39 L11 30 M26 39 L41 30"/><path d="M21 39 h10 v4 h-10 Z" fill="${B}"/>`,
  etoile: `<path d="M26 10 L30 21 L42 21.5 L32.5 29 L36 41 L26 34 L16 41 L19.5 29 L10 21.5 L22 21 Z" fill="${J}" stroke-linejoin="round"/><circle cx="26" cy="26" r="1.6" fill="${B}"/>`,
  ancre: `<circle cx="26" cy="13" r="3.5" fill="${W}"/><path d="M26 16.5 V41 M19 22 H33 M12 31 C13 39 20 41 26 41 C32 41 39 39 40 31 M12 31 l-2.5 5 M12 31 l5 2 M40 31 l2.5 5 M40 31 l-5 2"/>`,
  vague: `<path d="M9 22 q5 -7 10 0 t10 0 t10 0 t5 -3 M9 31 q5 -7 10 0 t10 0 t10 0 t5 -3 M9 40 q5 -7 10 0 t10 0 t10 0 t5 -3"/>`,
  goutte: `<path d="M26 10 C33 20 37 26 37 31 A11 11 0 0 1 15 31 C15 26 19 20 26 10 Z" fill="${B}"/><path d="M21 31 a5 5 0 0 0 5 5" stroke="${W}"/>`,
};

/** Un carreau décoré (52 × 52) : motif au centre, quarts de rosace dans les coins, comme sur un carreau de Delft. */
export function carreauSvg(motif: Motif): string {
  const coin = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="7" fill="none"/><circle cx="${x}" cy="${y}" r="2.5" fill="${B}" stroke="none"/>`;
  return `<svg class="carreau-motif" viewBox="0 0 52 52" aria-hidden="true" focusable="false"><g fill="none" stroke="${B}" stroke-width="2.2" stroke-linecap="round">${coin(0, 0)}${coin(52, 0)}${coin(0, 52)}${coin(52, 52)}${TRAITS[motif]}</g></svg>`;
}

/** Le feu du phare, pour le carreau du bouton principal : une lanterne et ses rayons. */
export function feuSvg(): string {
  return `<svg class="feu" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M16 3 V7 M5.5 7.5 L8.3 10.3 M26.5 7.5 L23.7 10.3 M2 18 H6 M30 18 H26"/><path d="M11 29 V18 a5 5 0 0 1 10 0 V29 Z" fill="currentColor" stroke-linejoin="round"/></g></svg>`;
}
