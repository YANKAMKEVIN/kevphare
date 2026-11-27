import { describe, expect, it } from 'vitest';
import { findGroups, findRuns, planSpecial } from '../../src/core/matches';
import { fromRows } from './helpers';

describe('alignements', () => {
  it('trouve une ligne horizontale de 3', () => {
    const b = fromRows(['0 0 0 1', '1 2 3 4', '2 3 4 1']);
    const runs = findRuns(b);
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ dir: 'h', cells: [0, 1, 2] });
  });
  it('trouve une colonne et ignore les trous', () => {
    const b = fromRows(['1 2', '1 3', '1 4', '# 5', '1 6']);
    const runs = findRuns(b);
    expect(runs).toHaveLength(1);
    expect(runs[0]?.dir).toBe('v');
    expect(runs[0]?.cells).toHaveLength(3);
  });
  it('le phare et les caisses ne s’alignent pas', () => {
    const b = fromRows(['0 P 0 0', 'c1 1 1 c1']);
    expect(findRuns(b)).toHaveLength(0);
  });
  it('regroupe un L en un seul groupe et en fait une bombe', () => {
    const b = fromRows(['2 1 3', '2 3 1', '2 2 2']);
    const groups = findGroups(b);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.cells).toHaveLength(5);
    const plan = planSpecial(groups[0]!, []);
    expect(plan?.special).toBe('bomb');
    expect(plan?.idx).toBe(b.idx(0, 2));
  });
  it('4 en ligne : fusée dans l’axe, placée sur la case préférée', () => {
    const b = fromRows(['3 3 3 3 1']);
    const g = findGroups(b)[0]!;
    expect(planSpecial(g, [2])).toEqual({ idx: 2, special: 'rocketH', color: 3 });
    const v = fromRows(['4', '4', '4', '4']);
    expect(planSpecial(findGroups(v)[0]!, [])?.special).toBe('rocketV');
  });
  it('5 en ligne : phare sans couleur', () => {
    const b = fromRows(['1 1 1 1 1']);
    expect(planSpecial(findGroups(b)[0]!, [])).toEqual({ idx: 2, special: 'phare', color: -1 });
  });
  it('3 en ligne : pas d’objet spécial', () => {
    const b = fromRows(['1 1 1']);
    expect(planSpecial(findGroups(b)[0]!, [])).toBeNull();
  });
});
