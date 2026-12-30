import { sample } from '@services/api/quest/__samples__';
import {
  initialsOf,
  toAppeal,
  toBadges,
  toLeaderboard,
  toPassport,
  toPrivacy,
  toXpEntry,
  toXpHistory,
  updatedAgo,
} from '../rewards.mappers';

describe('rewards mappers (real ist-core samples)', () => {
  it('maps XP history like the web table', () => {
    const tx = sample('xpHistory');
    const h = toXpHistory(sample('rewards'), tx, []);
    expect(h.summary).toEqual({ total: 105, week: 0, month: 70, badges: 2 });
    expect(h.entries).toHaveLength(8);
    expect(h.entries[0]).toMatchObject({
      id: '29',
      date: '13 Dec 2026, 10:00 am',
      title: 'Daily Mini Quest completed (v1)',
      kindLabel: 'Award',
      amount: 15,
      reversed: false,
    });
    expect(h.entries[0].detail).toBeUndefined();
  });

  it('labels capped, reversed and staff entries', () => {
    const base = sample('xpHistory').items[1];
    expect(
      toXpEntry({
        ...base,
        cap_decision: 'partial',
        amount: 5,
        requested_amount: 10,
      }).detail,
    ).toBe('Capped: 5 of 10 XP.');
    expect(
      toXpEntry({
        ...base,
        kind: 'reversal',
        rule: null,
        reversal_of: 28,
        amount: -10,
      }),
    ).toMatchObject({
      title: 'Reversal of transaction #28',
      kindLabel: 'Reversal',
    });
    expect(toXpEntry({ ...base, reversed_by: 40 }).reversed).toBe(true);
    expect(
      toXpEntry({ ...base, kind: 'manual', rule: null, note: 'Helped peers' }),
    ).toMatchObject({
      title: 'Awarded by staff',
      kindLabel: 'Manual award',
      detail: 'Helped peers',
    });
  });

  it('lists earned badges first, with progress on locked ones', () => {
    const b = toBadges(sample('badges'));
    expect(b.map(x => [x.id, x.earned])).toEqual([
      ['2', true],
      ['1', true],
      ['3', false],
      ['4', false],
    ]);
    expect(b[2]).toMatchObject({
      icon: 'flame',
      tone: 'primary',
      progress: 0,
      description: 'Practised on IST Quest seven days in a row.',
    });
    // colours follow the icon, as in the prototype: star orange, code purple
    expect(b[0]).toMatchObject({ icon: 'star', tone: 'primary' });
    expect(b[1]).toMatchObject({ icon: 'code', tone: 'secondary' });
  });

  it('adds the count to a locked badge that needs more than one', () => {
    const d = sample('badges');
    const streak = d.catalogue[2];
    const [b] = toBadges({
      ...d,
      catalogue: [
        { ...streak, progress: { current: 3, target: 10, label: '' } },
      ],
    });
    expect(b.progress).toBe(30);
    expect(b.description).toMatch(/in a row\. 3 of 10\.$/);
  });

  it('maps a board with the student in it, and an empty one', () => {
    const now = Date.parse('2026-12-15T09:41:22Z');
    const b = toLeaderboard(sample('leaderboard1'), now);
    expect(b.valueLabel).toBe('XP');
    expect(b.final).toBe(false);
    expect(b.rows[1]).toMatchObject({
      rank: 2,
      name: 'Test Student',
      initials: 'TS',
      xp: 105,
      isMe: true,
    });
    expect(b.me).toBeNull();
    expect(b.updated).toBe('Updated 12 minutes ago');
    const week = toLeaderboard(sample('leaderboard2'), now);
    expect(week.valueLabel).toBe('XP this week');
    expect(week.rows).toEqual([]);
  });

  it('adds my row below the top list and hides anonymous names', () => {
    const d = sample('leaderboard1');
    const me = d.items.splice(1, 1)[0];
    d.items[0].anonymous = true;
    const b = toLeaderboard({ ...d, me: { ...me, rank: 30 } });
    expect(b.me).toMatchObject({ rank: 30, isMe: true });
    expect(b.rows[0]).toMatchObject({
      name: 'Anonymous student',
      initials: '?',
    });
  });

  it('maps privacy', () => {
    expect(toPrivacy(sample('privacy'))).toEqual({
      optOut: false,
      alias: null,
      aliasStatus: 'none',
      pendingAlias: null,
      rejectReason: null,
    });
  });

  it('maps the passport: profile, verified skills, achievements', () => {
    const pp = toPassport(sample('passport'), [], null);
    expect(pp).toMatchObject({
      name: 'Test Student',
      initials: 'TS',
      passportId: 'P001',
      programme: 'IST · Year 1 · CSE-A · Test Campus Pune',
      updated: '15 Dec 2026',
      shareUrl: null,
    });
    expect(pp.skills).toEqual([
      expect.objectContaining({
        id: 'c_programming',
        level: 2,
        levelLabel: 'Intermediate',
        verifiedOn: '2 Dec',
      }),
    ]);
    expect(pp.contributions.map(r => [r.id, r.pending])).toEqual([
      ['a3', false],
      ['a1', false],
      ['a4', true],
    ]);
    expect(pp.contributions[2].date).toBe('Pending');
  });

  it('maps an appeal with its decision', () => {
    const d = sample('appeals');
    expect(toAppeal(d.items[0], d.about_options)).toMatchObject({
      title: 'Contest: November Warm-up · Score',
      sent: 'Sent 24 Nov · decided 25 Nov',
      status: 'rejected',
      statusLabel: 'Not accepted',
    });
    // the server's word for an accepted appeal
    expect(
      toAppeal(
        { ...d.items[0], status: 'upheld', about: null },
        d.about_options,
      ),
    ).toMatchObject({
      title: 'Contest: November Warm-up',
      status: 'accepted',
      statusLabel: 'Accepted',
    });
  });

  it('helpers', () => {
    expect(initialsOf('Asha Pune')).toBe('AP');
    expect(initialsOf('coder')).toBe('C');
    expect(updatedAgo(null)).toBe('');
    expect(
      updatedAgo('2026-12-15T09:00:00Z', Date.parse('2026-12-15T09:00:20Z')),
    ).toBe('Updated just now');
  });
});
