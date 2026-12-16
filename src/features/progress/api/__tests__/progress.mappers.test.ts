import { sample } from '@services/api/quest/__samples__';
import {
  toAchievements,
  toActivity,
  toContestRows,
  toSkillLevels,
  toWeakTopics,
} from '../progress.mappers';

describe('progress mappers (real samples)', () => {
  const skills = sample('mastery').skills;
  const results = [
    { contest: sample('contestsPast').items[0], analysis: sample('analysis') },
  ];

  it('builds 140 days of activity ending today', () => {
    const a = toActivity(sample('streak'), sample('submissions').items);
    expect(a).toHaveLength(140);
    // 13 Dec qualified, accepted submission that day (IST)
    expect(a[138]).toBe(100);
    // 14 Dec: a submission, no accept yet
    expect(a[139]).toBe(30);
    expect(a.slice(0, 100).every(v => v === 0)).toBe(true);
  });

  it('maps verified levels with the server labels', () => {
    const py = toSkillLevels(skills).find(s => s.id === 'demo-python')!;
    expect(py).toMatchObject({
      level: 2,
      levelLabel: 'Practitioner',
      verifiedOn: '5 Dec',
    });
  });

  it('weak topics are the least solved, lowest first', () => {
    expect(toWeakTopics(skills)[0].score).toBe(0);
  });

  it('verified achievements come from the Passport, like the web', () => {
    expect(toAchievements(sample('achievements').items)).toEqual([
      {
        id: '2',
        title: 'C Programming: level 2',
        date: 'IST Quest · verified 2 Dec 2026',
      },
      {
        id: '3',
        title: 'Smart India Hackathon 2026 internal round: finalist',
        date: 'Test Campus Pune Innovation Cell · verified 1 Dec 2026',
      },
      {
        id: '1',
        title: 'Programming in C: Course Certificate',
        date: 'Intellipaat · verified 19 Nov 2026',
      },
    ]);
  });

  it('contest rows', () => {
    expect(toContestRows(results)[0]).toMatchObject({
      title: 'Weekly Contest #1',
      detail: '2nd of 4 · final',
      pending: false,
    });
  });
});
