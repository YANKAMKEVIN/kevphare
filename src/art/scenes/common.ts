/** Briques communes des décors SVG de l'île (viewBox 400×300). */

export interface Sky {
  top: string;
  mid: string;
  horizon: string;
  sea: [string, string];
}

export function task(id: string, ruin: string, neuf: string): string {
  return `<g class="t" data-task="${id}"><g class="ruine">${ruin}</g><g class="neuf">${neuf}</g></g>`;
}

export function frame(place: string, sky: Sky, horizonY: number, body: string, extraDefs = ''): string {
  return `<svg class="scene scene-${place}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Décor : ${place}">
<defs>
  <linearGradient id="sky-${place}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.top}"/><stop offset=".6" stop-color="${sky.mid}"/><stop offset="1" stop-color="${sky.horizon}"/></linearGradient>
  <linearGradient id="sea-${place}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.sea[0]}"/><stop offset="1" stop-color="${sky.sea[1]}"/></linearGradient>
  <radialGradient id="warm-${place}"><stop offset="0" stop-color="#fff1c1" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc35c" stop-opacity=".55"/><stop offset="1" stop-color="#ffc35c" stop-opacity="0"/></radialGradient>
  <filter id="paper-${place}" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#0a1420" flood-opacity=".35"/></filter>
  ${extraDefs}
</defs>
<rect width="400" height="${horizonY + 2}" fill="url(#sky-${place})"/>
<rect y="${horizonY}" width="400" height="${300 - horizonY}" fill="url(#sea-${place})"/>
<g class="waves" stroke="#ffffff" stroke-opacity=".18" stroke-width="1.6" stroke-linecap="round">
  ${[0, 1, 2, 3, 4].map((i) => `<path class="wave w${i % 3}" d="M${20 + i * 77} ${horizonY + 14 + i * 9} h${26 + (i % 2) * 12}"/>`).join('')}
</g>
<g filter="url(#paper-${place})">${body}</g>
</svg>`;
}

export function glow(cx: number, cy: number, r: number, place: string): string {
  return `<circle class="halo" cx="${cx}" cy="${cy}" r="${r}" fill="url(#warm-${place})"/>`;
}

export function cloud(x: number, y: number, s: number, color: string): string {
  return `<g class="cloud" transform="translate(${x} ${y}) scale(${s})" fill="${color}"><ellipse cx="0" cy="0" rx="26" ry="9"/><ellipse cx="-12" cy="-5" rx="12" ry="9"/><ellipse cx="8" cy="-8" rx="14" ry="11"/></g>`;
}
