import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { carreauSvg, feuSvg, fresqueSvg, LANTERNE, MOTIFS, phareSvg } from '../../src/ui/faience/motifs';
import { COUPLES, FAIENCE, NUANCES, VERBE } from '../../src/ui/faience/palette';
import { contrast, hex } from '../support/vision';

const DIR = 'src/ui/faience';
const css = (name: string) => readFileSync(join(DIR, name), 'utf8');
const sheets = readdirSync(DIR).filter((f) => f.endsWith('.css'));
const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe('identité « Faïence de bord de mer »', () => {
  it('garde les quatre émaux de la planche', () => {
    expect(FAIENCE).toEqual({ bleu: '#1E5AA8', email: '#FFFFFF', jaune: '#F6C431', rouge: '#D5372E' });
  });

  it('déclare en CSS les mêmes couleurs que la palette', () => {
    const matiere = css('matiere.css');
    for (const [k, v] of Object.entries({ ...FAIENCE, ...NUANCES })) {
      const m = new RegExp(`--${kebab(k)}: (#[0-9a-fA-F]{6});`).exec(matiere);
      expect(m?.[1]?.toUpperCase(), `--${kebab(k)}`).toBe(v.toUpperCase());
    }
  });

  it('reste lisible : chaque couple texte / fond atteint 4,5:1', () => {
    for (const c of COUPLES) expect(contrast(hex(c.texte), hex(c.fond)), c.nom).toBeGreaterThanOrEqual(4.5);
  });

  it('a son verbe : on allume, on ne « joue » pas', () => {
    expect(VERBE).toEqual({ premier: 'Allumer', reprise: 'Rallumer' });
    for (const f of ['title.ts', 'home.ts', 'modals.ts', 'result.ts']) expect(readFileSync(join('src/ui', f), 'utf8'), f).not.toMatch(/'Jouer'/);
  });

  it('embarque Lilita One et sa licence (jeu hors ligne, aucun CDN)', () => {
    for (const f of ['lilita-one-latin-400-normal.woff2', 'lilita-one-latin-ext-400-normal.woff2', 'OFL-LilitaOne.txt']) expect(existsSync(join(DIR, 'fonts', f)), f).toBe(true);
    expect(readFileSync(join(DIR, 'fonts/OFL-LilitaOne.txt'), 'utf8')).toContain('SIL Open Font License');
    expect(css('matiere.css')).toMatch(/--display: 'Lilita One'/);
    for (const f of sheets) expect(css(f), f).not.toMatch(/https?:\/\//);
  });

  it('n’a plus les composants du moule commun', () => {
    const all = sheets.map(css).join('\n') + readFileSync('src/ui/styles.css', 'utf8');
    // Ni pastille (bouton arrondi), ni police de l'ancienne affiche, ni ruban, ni bulle crème.
    expect(all).not.toMatch(/border-radius: (999|99)px/);
    expect(all).not.toMatch(/Fraunces|\.ribbon|#f6ecd8|#ffc35c/i);
  });
});

describe('dessins de faïence', () => {
  const svgs: [string, string][] = [['phare', phareSvg()], ['fresque', fresqueSvg()], ['feu', feuSvg()], ...MOTIFS.map((m): [string, string] => [m, carreauSvg(m)])];

  it('sont décoratifs, autonomes et bien formés', () => {
    for (const [nom, svg] of svgs) {
      expect(svg, nom).toMatch(/^<svg [^>]*aria-hidden="true"/);
      expect(svg.trim().endsWith('</svg>'), nom).toBe(true);
      expect(svg, nom).not.toMatch(/href|url\(|<script|undefined|NaN/);
      // Autant de balises ouvertes que fermées.
      const open = (svg.match(/<(svg|g)\b/g) ?? []).length;
      const close = (svg.match(/<\/(svg|g)>/g) ?? []).length;
      expect(open, nom).toBe(close);
    }
  });

  it('n’emploient que les émaux de la palette', () => {
    const permis = new Set([...Object.values(FAIENCE), NUANCES.bleuFonce].map((c) => c.toUpperCase()));
    for (const [nom, svg] of svgs) for (const c of svg.match(/#[0-9a-fA-F]{6}/g) ?? []) expect(permis.has(c.toUpperCase()), `${nom} : ${c}`).toBe(true);
  });

  it('proposent cinq carreaux décorés distincts', () => {
    expect(new Set(MOTIFS.map(carreauSvg)).size).toBe(5);
  });
});

describe('faisceau du phare', () => {
  const mouvement = css('mouvement.css');

  it('part de la lanterne dessinée', () => {
    expect(phareSvg()).toContain(`viewBox="0 0 ${LANTERNE.largeur} ${LANTERNE.hauteur}"`);
    expect(mouvement).toContain(`* ${LANTERNE.x} / ${LANTERNE.hauteur}`);
    expect(mouvement).toContain(`* ${LANTERNE.y} / ${LANTERNE.hauteur}`);
    expect(css('titre.css')).toContain(`aspect-ratio: ${LANTERNE.largeur} / ${LANTERNE.hauteur}`);
  });

  it('n’anime que transform (travail du compositeur) et fait un tour complet', () => {
    const k = /@keyframes balayage \{ from \{ ([^}]*) \} to \{ ([^}]*) \} \}/.exec(mouvement);
    expect(k).not.toBeNull();
    const angle = (s: string) => Number(/^transform: rotate\((-?\d+)deg\) scale\(\d+\);$/.exec(s)?.[1]);
    expect(angle(k![2]!) - angle(k![1]!)).toBe(360);
  });

  it('s’arrête quand le système demande moins de mouvement', () => {
    const reduce = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(mouvement)?.[1] ?? '';
    expect(reduce).toContain('.faisceau');
    expect(reduce).toContain('animation: none');
  });
});
