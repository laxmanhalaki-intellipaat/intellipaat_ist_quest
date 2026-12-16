import { sample } from '@services/api/quest/__samples__';
import { toProblem } from '../../api/codeLab.mappers';
import { exitMessage, hintRows, modeLabel, resolveMode } from '../judge';

const problem = toProblem(sample('problem'));

describe('hintRows', () => {
  it('opens the hints the server released', () => {
    const rows = hintRows(problem, { tried: 0, shownUpTo: 0 });
    expect(rows.map(r => r.key)).toEqual(['hint1', 'editorial']);
    expect(rows[0]).toMatchObject({
      open: true,
      shown: false,
      rule: 'Open now',
    });
    expect(hintRows(problem, { tried: 0, shownUpTo: 1 })[0].shown).toBe(true);
  });

  it('describes locked hints from the release rule', () => {
    const locked = {
      hints: [
        {
          key: 'hint2',
          title: 'Hint 2',
          text: null,
          released: false,
          releaseRule: 'after_attempts',
          releaseAfterAttempts: 2,
        },
        {
          key: 'editorial',
          title: 'Editorial',
          text: null,
          released: false,
          releaseRule: 'after_solve',
          releaseAfterAttempts: null,
        },
      ],
    };
    const rows = hintRows(locked, { tried: 1, shownUpTo: 3 });
    expect(rows[0]).toMatchObject({
      open: false,
      shown: false,
      rule: 'Opens after 2 submissions · you have 1',
    });
    expect(rows[1].rule).toBe('Opens after you solve it');
  });
});

describe('modes', () => {
  it('takes the route mode, else the server context', () => {
    expect(resolveMode('contest', problem)).toBe('contest');
    expect(resolveMode(undefined, problem)).toBe('assignment');
    expect(
      resolveMode(undefined, { context: { type: 'practice', id: null } }),
    ).toBe('practice');
    expect(
      resolveMode(undefined, { context: { type: 'mini_quest', id: 4 } }),
    ).toBe('quest');
  });

  it('labels the mode and the exit dialog', () => {
    expect(modeLabel('assignment', 'Fri 18 Dec, 11:59 PM IST')).toBe(
      'Assignment · due Fri 18 Dec, 11:59 PM IST',
    );
    expect(exitMessage('contest', { busy: false, solved: false }).note).toBe(
      'The contest timer keeps running while you are away.',
    );
    expect(exitMessage('quest', { busy: true, solved: false }).note).toBeNull();
  });
});
