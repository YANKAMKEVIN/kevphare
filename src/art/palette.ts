/** Direction artistique « Nocturne marin » : palette unique partagée par le canvas et le SVG. */

export interface TileTone {
  name: string;
  base: string;
  dark: string;
  light: string;
  glow: string;
}

export const TILE_TONES: readonly TileTone[] = [
  { name: 'Coquillage', base: '#ff6f61', dark: '#a8283f', light: '#ffd0bb', glow: '#ff8f7a' },
  { name: 'Étoile de mer', base: '#ffb238', dark: '#b8580f', light: '#fff0a8', glow: '#ffc65c' },
  { name: 'Algue', base: '#45c77a', dark: '#14704a', light: '#c6f7d4', glow: '#6fe39b' },
  { name: 'Goutte', base: '#3aa6f2', dark: '#174f9c', light: '#d0eeff', glow: '#62c0ff' },
  { name: 'Nacre', base: '#8f5fe0', dark: '#3f2190', light: '#e6d6ff', glow: '#b494ff' },
  { name: 'Perle', base: '#efe7da', dark: '#8f7f6a', light: '#ffffff', glow: '#fff6e0' },
];

export const UI = {
  night: '#0b1826',
  abyss: '#0f2537',
  ink: '#173a54',
  lagoon: '#2a8c99',
  foam: '#eaf4f1',
  sand: '#f3dcaa',
  lantern: '#ffc35c',
  ember: '#ff8a4c',
  coral: '#ef5d5d',
} as const;
