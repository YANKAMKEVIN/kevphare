import { cloud, frame, glow, task } from './common';

const P = 'village';

const house = (x: number, w: number, h: number, wall: string, roof: string) => `
  <rect x="${x}" y="${200 - h}" width="${w}" height="${h}" fill="${wall}"/>
  <path d="M${x - 5} ${202 - h} L${x + w / 2} ${170 - h} L${x + w + 5} ${202 - h} Z" fill="${roof}"/>`;

const bulbs = (x1: number, x2: number, y: number, sag: number, lit: boolean) => {
  const n = 9;
  return `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}" stroke="#3b2f2a" stroke-width="1.1" fill="none"/>` +
    Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / (n + 1);
      const bx = x1 + (x2 - x1) * t;
      const by = y + 4 * sag * t * (1 - t) + 3;
      const c = ['#ffd27a', '#ff8f7a', '#9fe3ff', '#b8f5c9'][i % 4];
      return `<circle cx="${bx}" cy="${by}" r="2.6" fill="${lit ? c : '#55505a'}"/>${lit ? `<circle class="twinkle" cx="${bx}" cy="${by}" r="6" fill="${c}" opacity=".3"/>` : ''}`;
    }).join('');
};

export function villageScene(): string {
  const body = `
  ${cloud(320, 46, 1, '#ffd9b0')}${cloud(60, 70, 0.8, '#ffe2c2')}
  ${house(8, 92, 70, '#f2c48d', '#a5483a')}${house(108, 64, 84, '#9fd0c6', '#3f5f7e')}${house(228, 66, 80, '#f0a7a0', '#7a3f5e')}${house(302, 92, 66, '#cfe3a8', '#8a5a2e')}
  <rect x="180" y="58" width="40" height="142" fill="#d9c3a0"/><path d="M174 60 L200 26 L226 60 Z" fill="#6b4a3a"/>
  ${task(
    'clocher',
    `<circle cx="200" cy="88" r="13" fill="#9a9389" stroke="#5a5048" stroke-width="2"/><path d="M192 80 L206 96 M204 79 l-6 10" stroke="#3e3730" stroke-width="1.5"/><path d="M190 108 h20 v16 h-20 z" fill="#3e3730"/>`,
    `<circle cx="200" cy="88" r="13" fill="#fbf3dd" stroke="#6b4a3a" stroke-width="2.5"/><path d="M200 88 V79 M200 88 L207 92" stroke="#2b2238" stroke-width="2" stroke-linecap="round"/><path d="M190 108 h20 v16 h-20 z" fill="#3e3730"/><path d="M195 112 q5 -6 10 0 v8 h-10z" fill="#ffc35c"/>`,
  )}
  ${task(
    'boulangerie',
    `<rect x="26" y="150" width="56" height="34" fill="#5d5450"/><path d="M26 150 L82 184 M82 150 L26 184" stroke="#8a7a6a" stroke-width="5"/>`,
    `<rect x="26" y="150" width="56" height="34" fill="#ffd98a"/>${glow(54, 166, 40, P)}<g fill="#c98a4b" stroke="#8a5326" stroke-width="1.2"><ellipse cx="38" cy="178" rx="9" ry="5"/><ellipse cx="56" cy="179" rx="10" ry="5"/><ellipse cx="72" cy="177" rx="7" ry="5"/></g>
     <path d="M20 146 H88 L84 136 H24 Z" fill="#c94f3d"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${24 + i * 13} 146 a6.5 5 0 0 0 13 0" fill="${i % 2 ? '#c94f3d' : '#f4ede1'}"/>`).join('')}`,
  )}
  <rect y="200" width="400" height="100" fill="#d9c3a0"/>
  <g stroke="#bfa57f" stroke-width="1"><path d="M0 224 H400 M0 252 H400 M0 280 H400"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 44 + (i % 2) * 20} 200 V300"/>`).join('')}</g>
  ${task('guirlandes', `<path d="M100 120 Q140 150 180 124" stroke="#3b2f2a" stroke-width="1" fill="none" opacity=".5"/>`, bulbs(100, 180, 122, 10, true) + bulbs(220, 302, 126, 10, true) + bulbs(20, 380, 104, 28, true))}
  ${task(
    'fontaine',
    `<ellipse cx="200" cy="236" rx="46" ry="12" fill="#a59b8c"/><ellipse cx="200" cy="232" rx="40" ry="8" fill="#8a8072"/><path d="M180 232 l8 4 l-4 3 M214 230 l6 5" stroke="#5f574c" stroke-width="1.2"/><rect x="195" y="206" width="10" height="26" fill="#a59b8c"/>`,
    `<ellipse cx="200" cy="236" rx="46" ry="12" fill="#c4b8a4"/><ellipse cx="200" cy="232" rx="40" ry="8" fill="#5fb8e0"/><rect x="195" y="206" width="10" height="26" fill="#c4b8a4"/>
     <g class="jets" stroke="#bfe6ff" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M200 206 Q186 190 176 228"/><path d="M200 206 Q214 190 224 228"/><path d="M200 206 V188"/></g>`,
  )}
  ${task(
    'fete',
    '',
    `<rect x="40" y="258" width="130" height="12" rx="3" fill="#f4ede1"/><rect x="40" y="268" width="130" height="5" fill="#ef5d5d"/><rect x="230" y="258" width="130" height="12" rx="3" fill="#f4ede1"/><rect x="230" y="268" width="130" height="5" fill="#3aa6f2"/>
     <g fill="#c98a4b"><circle cx="60" cy="256" r="5"/><circle cx="100" cy="256" r="4"/><circle cx="270" cy="256" r="5"/></g><g fill="#ef5d5d"><circle cx="140" cy="256" r="4"/><circle cx="320" cy="256" r="4"/></g>
     ${[70, 150, 250, 330].map((x) => `<rect x="${x - 1}" y="226" width="2" height="32" fill="#3b2f2a"/><rect x="${x - 6}" y="216" width="12" height="12" rx="4" fill="#ffc35c"/>${glow(x, 222, 18, P)}`).join('')}
     <g class="confetti">${Array.from({ length: 18 }, (_, i) => `<rect x="${(i * 53) % 390}" y="${210 + ((i * 37) % 40)}" width="3" height="5" fill="${['#ef5d5d', '#ffc35c', '#45c77a', '#3aa6f2', '#a77bf0'][i % 5]}" transform="rotate(${i * 25} ${(i * 53) % 390} ${210 + ((i * 37) % 40)})"/>`).join('')}</g>`,
  )}`;
  return frame(P, { top: '#f59e5f', mid: '#f7b984', horizon: '#fde2b8', sea: ['#e7a978', '#c98a62'] }, 196, body);
}
