import { cloud, frame, glow, task } from './common';

const P = 'quai';

const planks = (broken: boolean) =>
  Array.from({ length: 16 }, (_, i) => {
    const x = 150 + i * 14.5;
    if (broken && [2, 3, 7, 11, 12, 14].includes(i)) return '';
    const tilt = broken ? (i % 3) - 1 : 0;
    return `<rect x="${x}" y="${222 + i * 0.6}" width="13" height="9" rx="1.5" fill="${broken ? '#6f747c' : '#c08a52'}" transform="rotate(${tilt * 4} ${x + 6} 226)"/>`;
  }).join('');

const posts = (broken: boolean) =>
  [158, 214, 270, 326, 378].map((x, i) => `<rect x="${x}" y="${228 + i}" width="6" height="${broken && i % 2 ? 20 : 34}" fill="${broken ? '#4f555c' : '#7a4a26'}" transform="rotate(${broken ? (i % 2 ? 8 : -5) : 0} ${x} 230)"/>`).join('');

const lantern = (x: number, lit: boolean) => `
  <rect x="${x - 2}" y="168" width="4" height="56" fill="#2c3440"/>
  <path d="M${x - 8} 160 h16 l-3 -6 h-10 z" fill="#2c3440"/>
  <rect x="${x - 7}" y="160" width="14" height="14" rx="2" fill="${lit ? '#ffd77a' : '#4a5563'}" stroke="#2c3440" stroke-width="2"/>
  ${lit ? glow(x, 167, 26, P) : `<path d="M${x - 5} 162 l8 10" stroke="#2c3440" stroke-width="1.2"/>`}`;

const flags = ['#ef5d5d', '#ffc35c', '#45c77a', '#3aa6f2', '#a77bf0', '#efe7da', '#ef5d5d', '#ffc35c', '#45c77a', '#3aa6f2'];

export function quaiScene(): string {
  const body = `
  <circle cx="300" cy="138" r="24" fill="#ffe1a8" opacity=".9"/>
  ${cloud(80, 60, 1.2, '#f3c6c8')}${cloud(250, 40, 0.9, '#e7b3c0')}${cloud(360, 80, 0.7, '#f3c6c8')}
  <path d="M220 152 Q270 118 320 132 T400 128 V152 Z" fill="#5a5a86"/>
  <path d="M344 132 l4 -36 h8 l4 36 z" fill="#3e3f66"/><rect x="345" y="88" width="14" height="9" fill="#3e3f66"/>
  <path d="M0 152 Q60 132 120 146 T200 150 V152 H0 Z" fill="#6c6596"/>
  <g fill="#7e74a6"><rect x="40" y="128" width="16" height="16"/><path d="M38 128 l10 -9 l10 9z"/><rect x="66" y="134" width="12" height="12"/><path d="M64 134 l8 -7 l8 7z"/></g>
  ${task('ponton', `${posts(true)}${planks(true)}`, `${posts(false)}${planks(false)}<path d="M150 221 L382 231" stroke="#e4b37a" stroke-width="1.2" opacity=".7"/>`)}
  <path d="M0 206 L168 214 L186 300 H0 Z" fill="#6d6a75"/>
  <path d="M0 200 L170 210 L168 216 L0 208 Z" fill="#9b93a6"/>
  <g stroke="#57535f" stroke-width="1.2" opacity=".7"><path d="M0 230 L172 236 M0 256 L178 262 M0 282 L183 288 M40 210 V300 M90 212 V300 M135 214 V300"/></g>
  ${task('lanternes', [190, 262, 334].map((x) => lantern(x, false)).join(''), [190, 262, 334].map((x) => lantern(x, true)).join(''))}
  ${task(
    'barque',
    `<g transform="rotate(-14 250 262)"><path d="M212 258 Q250 276 290 258 L284 270 Q250 284 218 270 Z" fill="#5d6670"/><path d="M220 262 h66" stroke="#3e454d" stroke-width="2"/></g><rect x="200" y="268" width="110" height="20" fill="url(#sea-${P})" opacity=".9"/>`,
    `<g class="bob"><path d="M210 256 Q250 274 292 256 L286 268 Q250 282 216 268 Z" fill="#e0564a" stroke="#7a2a22" stroke-width="2"/><path d="M214 261 Q250 276 290 261" stroke="#f4ede1" stroke-width="3" fill="none"/><rect x="249" y="222" width="3" height="38" fill="#7a4a26"/><path d="M252 224 L276 252 L252 252 Z" fill="#f4ede1"/><path d="M216 284 Q250 292 286 284" stroke="#e0564a" stroke-opacity=".35" stroke-width="3"/></g>`,
  )}
  ${task(
    'etal',
    `<path d="M24 206 L64 168 L70 172 L34 208 Z" fill="#6b6460"/><path d="M80 210 L126 190 L128 196 L86 214 Z" fill="#5d5652"/><rect x="40" y="196" width="50" height="8" fill="#57504c" transform="rotate(8 65 200)"/>`,
    `<rect x="26" y="168" width="4" height="40" fill="#7a4a26"/><rect x="122" y="168" width="4" height="40" fill="#7a4a26"/>
     <rect x="28" y="186" width="96" height="22" rx="2" fill="#a86b3a"/><rect x="28" y="186" width="96" height="4" fill="#c98a4b"/>
     <path d="M20 168 H132 L128 154 H24 Z" fill="#f4ede1"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${24 + i * 15} 154 h8 l-1 14 h-9 z" fill="#ef5d5d"/>`).join('')}
     ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${20 + i * 16} 168 a8 6 0 0 0 16 0" fill="${i % 2 ? '#ef5d5d' : '#f4ede1'}"/>`).join('')}
     <ellipse cx="50" cy="186" rx="12" ry="4" fill="#3aa6f2"/><ellipse cx="78" cy="185" rx="10" ry="4" fill="#9fd8d0"/><ellipse cx="102" cy="186" rx="11" ry="4" fill="#ffb238"/>`,
  )}
  ${task(
    'fanions',
    `<path d="M128 156 Q160 190 186 160" stroke="#3a3f48" stroke-width="1.2" fill="none"/>`,
    `<path d="M128 154 Q158 182 190 158 Q226 184 262 158 Q298 184 334 158" stroke="#2c3440" stroke-width="1.2" fill="none"/>
     ${flags.map((c, i) => { const x = 136 + i * 20; const y = 160 + Math.sin(((i % 3.6) / 3.6) * Math.PI) * 11; return `<path class="flag" d="M${x} ${y} l9 0 l-4.5 11 z" fill="${c}"/>`; }).join('')}`,
  )}`;
  return frame(P, { top: '#2b2f5a', mid: '#b97a9c', horizon: '#f6c39b', sea: ['#4a6a94', '#1c3554'] }, 152, body);
}
