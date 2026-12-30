import { PROBLEMS } from '../../__mocks__/practice.fixtures';
import {
  EMPTY_FILTERS,
  filterProblems,
  hasFilters,
  problemMeta,
  rowMeta,
} from '../problems';

describe('filterProblems', () => {
  it('returns everything with no filters', () => {
    expect(filterProblems(PROBLEMS, EMPTY_FILTERS)).toHaveLength(12);
  });
  it('searches titles and topics, ignoring case', () => {
    const byTitle = filterProblems(PROBLEMS, {
      ...EMPTY_FILTERS,
      query: 'SHUTTLE',
    });
    expect(byTitle.map(p => p.id)).toEqual(['1']);
    const byTopic = filterProblems(PROBLEMS, {
      ...EMPTY_FILTERS,
      query: 'heaps',
    });
    expect(byTopic.map(p => p.id)).toEqual(['6']);
  });
  it("keeps the server's ids and order, then narrows by level", () => {
    const ids = ['12', '1', 'gone', '6'];
    expect(filterProblems(PROBLEMS, EMPTY_FILTERS, ids).map(p => p.id)).toEqual(
      ['12', '1', '6'],
    );
    expect(
      filterProblems(
        PROBLEMS,
        { ...EMPTY_FILTERS, difficulty: 'Easy' },
        ids,
      ).every(p => p.difficulty === 'Easy'),
    ).toBe(true);
    expect(filterProblems(PROBLEMS, EMPTY_FILTERS, [])).toEqual([]);
  });
  it('can find nothing', () => {
    expect(
      filterProblems(PROBLEMS, { ...EMPTY_FILTERS, query: 'zzz' }),
    ).toEqual([]);
  });
});

describe('helpers', () => {
  it('detects active filters', () => {
    expect(hasFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasFilters({ ...EMPTY_FILTERS, query: '  ' })).toBe(false);
    expect(hasFilters({ ...EMPTY_FILTERS, skillId: '1' })).toBe(true);
    expect(hasFilters({ ...EMPTY_FILTERS, sort: 'oldest' })).toBe(true);
  });
  it('formats problem meta', () => {
    expect(problemMeta(PROBLEMS[0])).toBe('DSA L2 · Hashing · ~15 min');
    // API problems have no level or time estimate
    expect(
      problemMeta({ ...PROBLEMS[0], level: '', minutes: 0, topic: 'Graphs' }),
    ).toBe('DSA · Graphs');
  });
  it('row subtitle: skill and level, the tags as sent (else the type), time', () => {
    expect(
      rowMeta({ ...PROBLEMS[0], tags: ['arrays', 'dynamic-programming'] }),
    ).toBe('DSA L2 · arrays · dynamic-programming · ~15 min');
    expect(
      rowMeta({
        ...PROBLEMS[0],
        tags: [],
        problemType: 'sql_query',
        skill: '',
        level: '',
        minutes: 0,
      }),
    ).toBe('sql query');
  });
});
