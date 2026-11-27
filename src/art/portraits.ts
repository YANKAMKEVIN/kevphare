import { CHARACTERS, type CharacterId } from '../data/story';

/** Portraits en papier découpé, générés en SVG (aucune image externe). */

function hair(style: string, color: string): string {
  switch (style) {
    case 'long':
      return `<path d="M26 52c-4-22 8-36 24-36s28 14 24 36l4 30H22z" fill="${color}"/><path d="M30 40c4-12 14-16 22-16 10 0 16 6 18 14-10-2-22-6-28-12-2 6-6 10-12 14z" fill="${color}"/>`;
    case 'bun':
      return `<circle cx="50" cy="16" r="10" fill="${color}"/><path d="M28 46c0-16 10-26 22-26s22 10 22 26c-6-8-14-12-22-12s-16 4-22 12z" fill="${color}"/>`;
    case 'cap':
      return `<path d="M28 40c0-14 10-22 22-22s22 8 22 22z" fill="#25455e"/><rect x="24" y="36" width="52" height="7" rx="3" fill="#1b3448"/><path d="M30 37h40" stroke="#f2c14e" stroke-width="2.5"/><path d="M30 56c-4 10 2 20 6 22M70 56c4 10-2 20-6 22" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 70c6 6 18 6 24 0-4 10-20 10-24 0z" fill="${color}"/>`;
    case 'short':
      return `<path d="M28 48c-2-18 8-28 22-28s24 10 22 28c-4-10-12-14-22-14s-18 4-22 14z" fill="${color}"/><rect x="32" y="12" width="36" height="16" rx="8" fill="#fbf6ee"/><rect x="30" y="24" width="40" height="8" rx="4" fill="#efe4d2"/>`;
    case 'bald':
      return `<path d="M27 50c-2-20 9-30 23-30s25 10 23 30c-3-6-6-10-8-12-6 4-24 4-30 0-2 2-5 6-8 12z" fill="${color}"/><circle cx="41" cy="52" r="6" fill="none" stroke="#2b2238" stroke-width="2"/><circle cx="59" cy="52" r="6" fill="none" stroke="#2b2238" stroke-width="2"/><path d="M47 52h6" stroke="#2b2238" stroke-width="2"/>`;
    default:
      return '';
  }
}

function seagull(accent: string): string {
  return `
  <ellipse cx="50" cy="92" rx="34" ry="22" fill="#9aa6b1"/>
  <path d="M18 88c10-14 24-16 32-10-12 2-22 8-32 10z" fill="#7d8a96"/>
  <circle cx="50" cy="52" r="24" fill="#f4f1ea"/>
  <path d="M66 54l22 6-22 6z" fill="#f4a43a"/><circle cx="82" cy="61" r="2" fill="#d2452f"/>
  <circle cx="57" cy="47" r="4.5" fill="${accent}"/><circle cx="58.5" cy="45.5" r="1.5" fill="#fff"/>
  <path d="M50 40c4-3 10-3 13 0" stroke="#55606b" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}

export function portraitSvg(id: CharacterId, size = 96): string {
  const ch = CHARACTERS[id];
  const l = ch.look;
  const body =
    l.hairStyle === 'bird'
      ? seagull(l.accent)
      : `
  ${l.hairStyle === 'long' ? hair('long', l.hair) : ''}
  <path d="M14 100c2-22 16-30 36-30s34 8 36 30z" fill="${l.cloth}"/>
  <path d="M38 72l12 10 12-10" fill="none" stroke="${l.accent}" stroke-width="4" stroke-linejoin="round"/>
  <rect x="43" y="60" width="14" height="14" rx="5" fill="${l.skin}"/>
  <ellipse cx="50" cy="48" rx="20" ry="22" fill="${l.skin}"/>
  ${l.hairStyle !== 'long' ? hair(l.hairStyle, l.hair) : '<path d="M30 42c6-10 14-14 20-14 10 0 16 6 20 14-10 0-24-4-30-10-2 4-6 8-10 10z" fill="' + l.hair + '"/>'}
  <circle cx="42" cy="51" r="2.6" fill="#2a1d18"/><circle cx="58" cy="51" r="2.6" fill="#2a1d18"/>
  <circle cx="37" cy="58" r="4" fill="#f08a7a" opacity=".45"/><circle cx="63" cy="58" r="4" fill="#f08a7a" opacity=".45"/>
  <path d="M44 61c3 3 9 3 12 0" stroke="#5a2b22" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  return `<svg class="portrait" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${ch.name}">
  <defs><clipPath id="pc-${id}"><circle cx="50" cy="50" r="48"/></clipPath></defs>
  <circle cx="50" cy="50" r="48" fill="${l.accent}"/>
  <circle cx="50" cy="50" r="48" fill="url(#portraitShade)" opacity=".35"/>
  <g clip-path="url(#pc-${id})">${body}</g>
  <circle cx="50" cy="50" r="47" fill="none" stroke="#fff6e0" stroke-width="3"/>
</svg>`;
}

/** Phare stylisé du logo, avec faisceau animé par CSS. */
export function lighthouseSvg(lit: boolean): string {
  return `<svg class="logo-phare${lit ? ' lit' : ''}" viewBox="0 0 200 220" aria-hidden="true">
  <defs>
    <linearGradient id="lhBeam" x1="0" x2="1"><stop offset="0" stop-color="#fff2c2" stop-opacity=".95"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></linearGradient>
    <radialGradient id="lhGlow"><stop offset="0" stop-color="#fff4c8"/><stop offset=".4" stop-color="#ffc35c" stop-opacity=".7"/><stop offset="1" stop-color="#ffc35c" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="beam"><path d="M100 52 L330 22 L330 82 Z" fill="url(#lhBeam)"/><path d="M100 52 L330 22 L330 82 Z" fill="url(#lhBeam)" transform="rotate(180 100 52)"/></g>
  <circle class="glow" cx="100" cy="52" r="46" fill="url(#lhGlow)"/>
  <path d="M60 210 Q100 186 140 210 Z" fill="#0d2233"/>
  <path d="M78 196 L86 80 H114 L122 196 Z" fill="#f4ede1"/>
  <path d="M80 170 L82 148 H118 L120 170 Z M83 128 L84.5 106 H115.5 L117 128 Z" fill="#e0564a"/>
  <rect x="80" y="74" width="40" height="8" rx="2" fill="#173a54"/>
  <rect x="88" y="44" width="24" height="30" rx="3" fill="${lit ? '#ffe39a' : '#3a5a72'}" stroke="#173a54" stroke-width="4"/>
  <path d="M84 44 L100 26 L116 44 Z" fill="#e0564a" stroke="#173a54" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="100" cy="24" r="3.5" fill="#173a54"/>
  <rect x="94" y="176" width="12" height="20" rx="6" fill="#173a54"/>
</svg>`;
}
