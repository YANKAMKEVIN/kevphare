import type { LevelDef } from '../core/level';

/**
 * Les 36 niveaux de l'île aux Lueurs, 9 par chapitre.
 * Les coups indiqués sont une base : `npm run calibrate` les ajuste avec le bot.
 */
const F = (n: number) => Array<string>(n);
const full = (w: number, h: number) => F(h).fill('.'.repeat(w));

export const LEVEL_DEFS: readonly LevelDef[] = [
  // ─── Chapitre 1 · Le Quai des Brumes ───
  { id: 1, chapter: 1, layout: full(7, 7), colors: 4, moves: 20, goals: [{ kind: 'collect', color: 0, count: 30 }], tip: 'Fais glisser une pièce pour aligner 3 coquillages identiques.' },
  { id: 2, chapter: 1, layout: full(7, 8), colors: 4, moves: 20, goals: [{ kind: 'collect', color: 1, count: 32 }, { kind: 'collect', color: 2, count: 32 }] },
  { id: 3, chapter: 1, layout: full(8, 8), colors: 4, moves: 20, goals: [{ kind: 'collect', color: 3, count: 50 }], tip: 'Aligne 4 pièces pour créer une Fusée : elle balaie toute une ligne.' },
  {
    id: 4, chapter: 1, colors: 5, moves: 22, goals: [{ kind: 'sand' }], tip: 'Le sable disparaît quand tu fais un alignement par-dessus.',
    layout: ['........', '........', '..ssss..', '..ssss..', '..ssss..', '..ssss..', '........', '........'],
  },
  {
    id: 5, chapter: 1, colors: 5, moves: 22, goals: [{ kind: 'collect', color: 0, count: 40 }, { kind: 'collect', color: 4, count: 40 }], tip: 'Un alignement en L ou en T fabrique une Bombe.',
    layout: ['#......#', '........', '........', '........', '........', '........', '........', '#......#'],
  },
  {
    id: 6, chapter: 1, colors: 5, moves: 22, goals: [{ kind: 'sand' }, { kind: 'collect', color: 2, count: 30 }],
    layout: ['........', '.s.ss.s.', '........', '.s.ss.s.', '........', '.s.ss.s.', '........', '........'],
  },
  {
    id: 7, chapter: 1, colors: 5, moves: 22, goals: [{ kind: 'crate' }, { kind: 'collect', color: 1, count: 30 }], tip: 'Les caisses cèdent quand tu fais un alignement juste à côté.',
    layout: ['........', '........', '.c....c.', '.c....c.', '........', '...cc...', '........', '........'],
  },
  {
    id: 8, chapter: 1, colors: 5, moves: 24, goals: [{ kind: 'sand' }], tip: 'Le sable épais demande deux passages.',
    layout: ['........', 'c......c', '..SSSS..', '..SSSS..', 'c......c', '........', '........', '........'],
  },
  {
    id: 9, chapter: 1, colors: 5, moves: 25, goals: [{ kind: 'sand' }, { kind: 'crate' }], tip: 'Aligne 5 pièces pour allumer un Phare : échange-le avec une couleur pour toute l’effacer.',
    layout: ['...ss...', '..ssss..', '.ssssss.', '........', '.c.cc.c.', '........', '........', '........', '........'],
  },
  // ─── Chapitre 2 · La Maison du gardien ───
  {
    id: 10, chapter: 2, colors: 5, moves: 24, goals: [{ kind: 'collect', color: 0, count: 45 }, { kind: 'collect', color: 3, count: 45 }],
    layout: ['##....##', ...full(8, 7)],
  },
  {
    id: 11, chapter: 2, colors: 5, moves: 22, goals: [{ kind: 'net' }], tip: 'Les filets retiennent les pièces : aligne-les pour les libérer.',
    layout: ['........', '........', '..nnnn..', '........', '........', '..nnnn..', '........', '........'],
  },
  {
    id: 12, chapter: 2, colors: 5, moves: 24, goals: [{ kind: 'net' }, { kind: 'sand' }],
    layout: ['........', '.n....n.', '..s..s..', '...ss...', '...ss...', '..s..s..', '.n....n.', '........'],
  },
  {
    id: 13, chapter: 2, colors: 5, moves: 24, goals: [{ kind: 'crate' }, { kind: 'collect', color: 4, count: 40 }], tip: 'Les caisses cerclées de fer encaissent deux coups.',
    layout: ['........', '........', 'CC....CC', '........', '........', '...cc...', '........', '........'],
  },
  {
    id: 14, chapter: 2, colors: 5, moves: 24, goals: [{ kind: 'collect', color: 1, count: 45 }, { kind: 'collect', color: 2, count: 45 }],
    layout: ['###..###', '##....##', '#......#', '........', '........', '#......#', '##....##', '###..###'],
  },
  {
    id: 15, chapter: 2, colors: 5, moves: 25, goals: [{ kind: 'sand' }],
    layout: ['ssssssss', 's......s', 's......s', 's......s', 's......s', 's......s', 's......s', 'ssssssss'],
  },
  {
    id: 16, chapter: 2, colors: 5, moves: 25, goals: [{ kind: 'net' }, { kind: 'crate' }],
    layout: ['........', '.nnnnnn.', '........', 'c.c..c.c', '........', '.nnnnnn.', '........', '........'],
  },
  {
    id: 17, chapter: 2, colors: 5, moves: 25, goals: [{ kind: 'collect', color: 0, count: 35 }, { kind: 'collect', color: 2, count: 35 }, { kind: 'collect', color: 4, count: 35 }],
    layout: full(8, 9),
  },
  {
    id: 18, chapter: 2, colors: 5, moves: 28, goals: [{ kind: 'sand' }, { kind: 'crate' }],
    layout: ['..SSSS..', '.S....S.', 'S..cc..S', 'S.c..c.S', 'S.c..c.S', 'S..cc..S', '.S....S.', '..SSSS..'],
  },
  // ─── Chapitre 3 · Le Village des Lueurs ───
  {
    id: 19, chapter: 3, colors: 5, moves: 25, goals: [{ kind: 'collect', color: 0, count: 55 }, { kind: 'collect', color: 4, count: 55 }],
    layout: ['........', '........', '........', '###..###', '........', '........', '........', '........'],
  },
  {
    id: 20, chapter: 3, colors: 5, moves: 25, goals: [{ kind: 'sand' }],
    layout: ['s.s.s.s.', '.s.s.s.s', 's.s.s.s.', '.s.s.s.s', '........', '........', '........', '........'],
  },
  {
    id: 21, chapter: 3, colors: 5, moves: 25, goals: [{ kind: 'crate' }, { kind: 'collect', color: 2, count: 50 }],
    layout: ['#..##..#', '........', '........', '.CC..CC.', '........', '........', '........', '#..##..#'],
  },
  {
    id: 22, chapter: 3, colors: 5, moves: 25, goals: [{ kind: 'net' }],
    layout: ['nnn..nnn', '........', '........', '...nn...', '...nn...', '........', '........', 'nnn..nnn'],
  },
  {
    id: 23, chapter: 3, colors: 6, moves: 26, goals: [{ kind: 'collect', color: 1, count: 35 }, { kind: 'collect', color: 3, count: 35 }, { kind: 'collect', color: 5, count: 35 }], tip: 'Une sixième couleur arrive : les alignements se font plus rares.',
    layout: full(8, 8),
  },
  {
    id: 24, chapter: 3, colors: 5, moves: 26, goals: [{ kind: 'sand' }, { kind: 'crate' }],
    layout: ['..s..s..', '.sSssSs.', '..s..s..', '........', 'c.c..c.c', '........', '........', '........'],
  },
  {
    id: 25, chapter: 3, colors: 5, moves: 26, goals: [{ kind: 'collect', color: 0, count: 50 }, { kind: 'collect', color: 4, count: 50 }],
    layout: ['###..###', '##....##', '#......#', ...full(8, 5)],
  },
  {
    id: 26, chapter: 3, colors: 5, moves: 27, goals: [{ kind: 'net' }, { kind: 'sand' }],
    layout: ['mm....mm', 'm......m', '........', '...SS...', '...SS...', '........', 'm......m', 'mm....mm'],
  },
  {
    id: 27, chapter: 3, colors: 5, moves: 28, goals: [{ kind: 'sand' }, { kind: 'crate' }, { kind: 'net' }],
    layout: ['........', '.C....C.', '..sSSs..', '..sSSs..', '.C....C.', '........', 'nn....nn', '........'],
  },
  // ─── Chapitre 4 · Le Phare des Lueurs ───
  {
    id: 28, chapter: 4, colors: 5, moves: 26, goals: [{ kind: 'collect', color: 1, count: 55 }, { kind: 'collect', color: 2, count: 55 }],
    layout: ['##....##', '##....##', '#......#', '##....##', '##....##', '##....##', '#......#', '........'],
  },
  {
    id: 29, chapter: 4, colors: 5, moves: 28, goals: [{ kind: 'sand' }],
    layout: ['SSSSSSSS', 'S......S', 'S......S', 'SS....SS', 'SS....SS', 'S......S', 'S......S', 'SSSSSSSS'],
  },
  {
    id: 30, chapter: 4, colors: 6, moves: 28, goals: [{ kind: 'crate' }, { kind: 'collect', color: 5, count: 40 }],
    layout: ['c......c', '.c....c.', '..c..c..', '........', '........', '..c..c..', '.c....c.', 'c......c'],
  },
  {
    id: 31, chapter: 4, colors: 5, moves: 28, goals: [{ kind: 'net' }],
    layout: ['.n.nn.n.', 'n.n..n.n', '........', '........', '........', '........', 'n.n..n.n', '.n.nn.n.'],
  },
  {
    id: 32, chapter: 4, colors: 5, moves: 30, goals: [{ kind: 'sand' }, { kind: 'crate' }],
    layout: ['.........', '.........', '..sssss..', '..sSSSs..', '..sCCCs..', '..sSSSs..', '..sssss..', '.........', '.........'],
  },
  {
    id: 33, chapter: 4, colors: 6, moves: 30, goals: [{ kind: 'collect', color: 0, count: 45 }, { kind: 'collect', color: 2, count: 45 }, { kind: 'collect', color: 4, count: 45 }],
    layout: full(8, 9),
  },
  {
    id: 34, chapter: 4, colors: 5, moves: 30, goals: [{ kind: 'sand' }, { kind: 'crate' }],
    layout: ['##.SS.##', '#.cSSc.#', '..cSSc..', '...SS...', '...SS...', '..cSSc..', '#.cSSc.#', '##.SS.##'],
  },
  {
    id: 35, chapter: 4, colors: 5, moves: 30, goals: [{ kind: 'net' }, { kind: 'crate' }, { kind: 'sand' }],
    layout: ['m.m.m.m.', '.m.m.m.m', '........', '.C.CC.C.', '........', 's.s.s.s.', '.s.s.s.s', '........'],
  },
  {
    id: 36, chapter: 4, colors: 5, moves: 32, goals: [{ kind: 'sand' }, { kind: 'crate' }], tip: 'La grande lentille du phare. Tout se joue maintenant.',
    layout: ['...SS...', '..SSSS..', '.SS..SS.', 'SS.CC.SS', 'SS.CC.SS', '.SS..SS.', '..SSSS..', '...SS...'],
  },
];
