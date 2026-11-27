import { frame, glow, task } from './common';

const P = 'phare';

const stars = Array.from({ length: 34 }, (_, i) => `<circle class="star s${i % 3}" cx="${(i * 97) % 400}" cy="${(i * 61) % 140}" r="${0.6 + (i % 3) * 0.5}" fill="#fff8e0"/>`).join('');

export function phareScene(): string {
  const defs = `<linearGradient id="beam-${P}" x1="0" x2="1"><stop offset="0" stop-color="#fff2c2" stop-opacity=".85"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></linearGradient>`;
  const body = `
  ${stars}
  <path d="M318 40 a18 18 0 1 0 14 30 a14 14 0 1 1 -14 -30z" fill="#f6efd2"/>
  <path d="M300 176 h40 M296 188 h48 M304 200 h32" stroke="#f6efd2" stroke-opacity=".35" stroke-width="2"/>
  ${task('lumiere', '', `<g class="beams"><path d="M200 66 L560 20 L560 112 Z" fill="url(#beam-${P})"/><path d="M200 66 L-160 20 L-160 112 Z" fill="url(#beam-${P})"/></g>${glow(200, 66, 70, P)}
     <g class="boats"><path d="M40 222 q20 10 40 0 l-4 6 q-16 6 -32 0z" fill="#2c3440"/><path d="M60 220 v-20 l14 18z" fill="#f4ede1"/><path d="M330 236 q16 8 32 0 l-3 5 q-13 5 -26 0z" fill="#2c3440"/><path d="M346 234 v-16 l11 14z" fill="#f4ede1"/></g>`)}
  <path d="M90 300 Q120 230 170 236 Q200 214 236 234 Q290 226 320 300 Z" fill="#1a2a3c"/>
  <path d="M120 300 Q150 258 200 262 Q250 256 290 300 Z" fill="#22364b"/>
  <path d="M176 246 L184 84 H216 L224 246 Z" fill="#e9e1d2"/>
  <path d="M178 216 L180 186 H220 L222 216 Z M181 156 L182.6 126 H217.4 L219 156 Z" fill="#c94f3d"/>
  <path d="M176 246 L184 84 H200 L196 246 Z" fill="#000" opacity=".12"/>
  ${task(
    'mecanisme',
    `<rect x="174" y="80" width="52" height="5" fill="#3a4654"/><path d="M176 80 v-10 M190 80 v-6 M210 80 v-10" stroke="#3a4654" stroke-width="2"/>`,
    `<rect x="172" y="80" width="56" height="6" rx="2" fill="#2c3440"/><path d="M174 80 v-12 h52 v12 M186 80 v-12 M200 80 v-12 M214 80 v-12" stroke="#d9b45a" stroke-width="2" fill="none"/>
     <g class="gear" transform="translate(200 104)"><circle r="8" fill="none" stroke="#d9b45a" stroke-width="3" stroke-dasharray="3 2.5"/><circle r="3" fill="#d9b45a"/></g>`,
  )}
  ${task(
    'lentille',
    `<rect x="186" y="50" width="28" height="30" rx="3" fill="#2a3948" stroke="#1a2430" stroke-width="3"/><path d="M190 54 l10 12 l-6 10 M206 52 l-4 14" stroke="#4d6075" stroke-width="1.2"/>`,
    `<rect x="186" y="50" width="28" height="30" rx="3" fill="#ffe7a0" stroke="#1a2430" stroke-width="3"/><g fill="none" stroke="#e0a43a" stroke-width="1.2"><circle cx="200" cy="65" r="10"/><circle cx="200" cy="65" r="6"/><circle cx="200" cy="65" r="2.5"/></g><path class="glint" d="M190 54 l6 6" stroke="#fff" stroke-width="2"/>`,
  )}
  <path d="M180 50 L200 30 L220 50 Z" fill="#c94f3d" stroke="#1a2430" stroke-width="3" stroke-linejoin="round"/>
  ${task(
    'porte',
    `<rect x="190" y="214" width="20" height="32" rx="2" fill="#3e3a36"/><path d="M188 222 h24 M188 236 h24" stroke="#6b5c4c" stroke-width="5"/>`,
    `<rect x="190" y="214" width="20" height="32" rx="10" fill="#b8402f"/><circle cx="206" cy="232" r="1.6" fill="#ffc35c"/><rect x="214" y="214" width="6" height="8" rx="2" fill="#ffd77a"/>${glow(217, 218, 14, P)}`,
  )}
  ${task(
    'escalier',
    `${[0, 1, 2, 3, 4].map((i) => (i === 2 ? '' : `<rect x="${150 + i * 9}" y="${284 - i * 9}" width="16" height="5" fill="#45505c" transform="rotate(${(i % 2) * 6} ${150 + i * 9} ${284 - i * 9})"/>`)).join('')}`,
    `${[0, 1, 2, 3, 4].map((i) => `<rect x="${150 + i * 9}" y="${284 - i * 9}" width="18" height="6" rx="1" fill="#b8a98f"/>`).join('')}<path d="M150 270 L196 226" stroke="#d9b45a" stroke-width="2"/>${[0, 1, 2, 3].map((i) => `<path d="M${152 + i * 12} ${270 - i * 11} v10" stroke="#d9b45a" stroke-width="2"/>`).join('')}`,
  )}`;
  return frame(P, { top: '#08102a', mid: '#1c2656', horizon: '#3b3f7a', sea: ['#1a2c52', '#0b1830'] }, 180, body, defs);
}
