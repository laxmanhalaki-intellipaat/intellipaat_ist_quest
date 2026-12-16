import { buildSkills } from '../../__mocks__/skills.fixtures';
import {
  currentLevel,
  defaultSelected,
  levelGates,
  levelLabel,
  levelState,
  nextStep,
  topicRows,
} from '../levels';

const [python, dsa, java, sql] = buildSkills();

describe('levels', () => {
  it('works on the level above the verified one', () => {
    expect(currentLevel(python)).toBe(3);
    expect(defaultSelected(python)).toBe(3);
    expect(levelState(python, 2)).toBe('verified');
    expect(levelState(python, 3)).toBe('current');
    expect(levelState(python, 4)).toBe('locked');
    expect(defaultSelected({ ...python, level: 6 })).toBe(6);
  });

  it('labels levels', () => {
    expect(levelLabel(2)).toBe('L2 Practitioner');
    expect(levelLabel(0)).toBe('Not started');
  });

  it('gates: current level shows practice progress and a passed quiz', () => {
    const g = levelGates(python, 3);
    expect(g.map(x => x.status)).toEqual(['now', 'done', 'locked', 'locked']);
    expect(g[0].detail).toBe('18 of 24 problems solved');
    expect(g[1].detail).toBe('Passed on 24 Nov');
    expect(levelGates(dsa, 2)[0].detail).toBe('Keep going on the topics below');
  });

  it('gates: verified and future levels', () => {
    expect(levelGates(python, 1).every(x => x.status === 'done')).toBe(true);
    const future = levelGates(python, 5);
    expect(future[0]).toMatchObject({
      status: 'locked',
      detail: 'Opens after L4',
    });
  });

  it('topics: current level counts, locked topic, verified levels are full', () => {
    const rows = topicRows(python, 3);
    expect(rows[2]).toMatchObject({
      shown: 4,
      done: false,
      lockedForLevel: false,
    });
    expect(rows[5].lockedForLevel).toBe(true);
    expect(topicRows(python, 2).every(r => r.done)).toBe(true);
    expect(topicRows(python, 5).every(r => r.lockedForLevel)).toBe(true);
  });

  it('next step per selected level', () => {
    expect(nextStep(python, 3)).toMatchObject({
      action: 'practise',
      title: python.next,
    });
    expect(nextStep(python, 2)).toMatchObject({
      action: 'verified',
      title: 'L2 is verified',
    });
    expect(nextStep(python, 5)).toMatchObject({
      action: 'goToCurrent',
      title: 'Finish L3 first',
    });
    expect(nextStep(java, 4).action).toBe('practise');
    expect(nextStep(sql, 1).title).toBe('Start with SELECT & filtering');
  });
});
