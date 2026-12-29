import { buildSkills } from '../../__mocks__/skills.fixtures';
import {
  currentLevel,
  defaultSelected,
  levelLabel,
  levelState,
  nextStep,
  topicRows,
} from '../levels';

const [python, , java, sql] = buildSkills();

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

  it('topics: solved counts, a locked topic, and one with no problems', () => {
    const rows = topicRows(python);
    expect(rows.map(r => r.done)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    const empty = { ...python.topics[0], solved: 0, required: 0 };
    expect(topicRows({ ...python, topics: [empty] })[0].done).toBe(false);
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
