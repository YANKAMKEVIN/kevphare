import { cloud, frame, glow, task } from './common';

const P = 'maison';

const shutter = (x: number, blue: boolean) => `
  <rect x="${x}" y="140" width="24" height="28" rx="2" fill="${blue ? '#ffe7a3' : '#3b4651'}" stroke="#5a4535" stroke-width="2"/>
  <rect x="${x - 10}" y="140" width="9" height="28" rx="1.5" fill="${blue ? '#2a8c99' : '#7b8087'}" transform="rotate(${blue ? 0 : -9} ${x - 5} 140)"/>
  <rect x="${x + 25}" y="140" width="9" height="28" rx="1.5" fill="${blue ? '#2a8c99' : '#7b8087'}" transform="rotate(${blue ? 0 : 12} ${x + 30} 140)"/>
  ${blue ? `<rect x="${x - 4}" y="168" width="32" height="6" rx="2" fill="#a86b3a"/><g fill="#ef7aa0"><circle cx="${x + 2}" cy="166" r="3"/><circle cx="${x + 10}" cy="165" r="3"/><circle cx="${x + 18}" cy="166" r="3"/><circle cx="${x + 25}" cy="165" r="3"/></g>` : ''}`;

export function maisonScene(): string {
  const body = `
  ${cloud(70, 50, 1.1, '#ffffff')}${cloud(300, 36, 0.8, '#ffffff')}
  <path d="M0 176 Q100 150 200 160 T400 150 V300 H0 Z" fill="#7bb36a"/>
  <path d="M0 214 Q120 196 220 206 T400 196 V300 H0 Z" fill="#5f9a4e"/>
  <rect x="152" y="118" width="116" height="94" fill="#f1e4cc"/>
  <rect x="152" y="118" width="116" height="94" fill="#000" opacity=".04"/>
  ${task(
    'toit',
    `<path d="M140 124 L210 70 L280 124 Z" fill="#7d7f86"/><path d="M178 102 l14 -4 l6 10 l-14 5 z M228 96 l12 3 l-2 12 l-12 -2z" fill="#2b2f36"/><path d="M150 118 l20 -16" stroke="#5f6168" stroke-width="2"/>`,
    `<path d="M138 125 L210 68 L282 125 Z" fill="#c8553d"/>${[0, 1, 2, 3].map((i) => `<path d="M${150 + i * 6} ${118 - i * 11} H${270 - i * 6}" stroke="#9c3b2a" stroke-width="1.5"/>`).join('')}<path d="M138 125 L210 68 L282 125" stroke="#7a2a1e" stroke-width="3" fill="none" stroke-linejoin="round"/>`,
  )}
  <rect x="236" y="76" width="14" height="30" fill="#8d6e5a"/><rect x="233" y="72" width="20" height="6" fill="#6e5444"/>
  ${task('volets', shutter(170, false) + shutter(232, false), shutter(170, true) + shutter(232, true))}
  <rect x="199" y="166" width="22" height="46" rx="10" fill="#5a3d2b"/><circle cx="216" cy="190" r="1.8" fill="#ffc35c"/>
  ${task(
    'chemin',
    `<path d="M196 212 Q190 250 170 300 H240 Q228 250 224 212 Z" fill="#8a7a62"/>${Array.from({ length: 14 }, (_, i) => `<path d="M${150 + (i % 7) * 18} ${214 + Math.floor(i / 7) * 34} q10 -16 20 0 q-6 -20 14 -12" stroke="#3e4a2a" stroke-width="3" fill="none"/><circle cx="${158 + (i % 7) * 18}" cy="${222 + Math.floor(i / 7) * 34}" r="2" fill="#6b2a4a"/>`).join('')}`,
    `<path d="M196 212 Q190 250 170 300 H240 Q228 250 224 212 Z" fill="#d8c7a4"/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${210 - i * 4}" cy="${222 + i * 17}" rx="${9 + i * 2}" ry="5" fill="#bfae8a"/>`).join('')}`,
  )}
  ${task(
    'potager',
    `${Array.from({ length: 10 }, (_, i) => `<path d="M${24 + i * 11} 252 q4 -18 8 0 q3 -14 6 0" fill="#4a5a2e"/>`).join('')}`,
    `<g>${[0, 1, 2].map((r) => `<rect x="22" y="${216 + r * 16}" width="108" height="10" rx="4" fill="#7a5233"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${32 + k * 18}" cy="${214 + r * 16}" r="6" fill="#45a35c"/>${r === 0 ? `<circle cx="${34 + k * 18}" cy="${216}" r="2.6" fill="#ef5d5d"/>` : ''}`).join('')}`).join('')}
     <g stroke="#a86b3a" stroke-width="3"><path d="M16 266 H136"/>${[16, 40, 64, 88, 112, 136].map((x) => `<path d="M${x} 254 V270"/>`).join('')}</g></g>`,
  )}
  ${task(
    'poele',
    `<path d="M243 70 q-4 -8 2 -14" stroke="#9aa0a6" stroke-width="2" fill="none" opacity=".5"/>`,
    `<g class="smoke" fill="#f4f1ea"><circle cx="244" cy="62" r="6" opacity=".8"/><circle cx="252" cy="48" r="8" opacity=".6"/><circle cx="262" cy="32" r="10" opacity=".4"/></g>
     <rect x="170" y="140" width="24" height="28" fill="#ffcf6b" opacity=".85"/><rect x="232" y="140" width="24" height="28" fill="#ffcf6b" opacity=".85"/>${glow(182, 154, 30, P)}${glow(244, 154, 30, P)}`,
  )}`;
  return frame(P, { top: '#7fbbe6', mid: '#bfe0ef', horizon: '#fde7c8', sea: ['#5fa8c9', '#3c7fa6'] }, 160, body);
}
