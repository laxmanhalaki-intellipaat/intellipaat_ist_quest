import { sample } from '@services/api/quest/__samples__';
import {
  evidenceDataUri,
  humanize,
  skillChipsFromMe,
  toAchievementDetail,
  toPassportProfile,
  toPassportSkillChips,
} from '../passport.mappers';
import { toAchievementRows, toPassport } from '../rewards.mappers';

describe('passport mappers', () => {
  // real ist-core samples, 15 Dec
  it('maps the profile', () => {
    expect(toPassportProfile(sample('passportProfile'))).toEqual({
      name: 'Test Student',
      initials: 'TS',
      photoUrl: null,
      headline: 'First-year CSE student | Learning C and data structures',
      bio: expect.stringMatching(/^I am in my first year/),
      official: [
        { label: 'Roll number', value: 'P001' },
        { label: 'College', value: 'Test Campus Pune' },
        { label: 'Batch', value: 'Test 2026-2030' },
        { label: 'Semester', value: 'Year 1' },
        { label: 'Class', value: 'CSE-A' },
        { label: 'Program', value: 'IST' },
      ],
      // the empty website is left out
      links: [
        {
          key: 'github',
          label: 'GitHub',
          url: 'https://github.com/teststudent-p001',
        },
        {
          key: 'linkedin',
          label: 'LinkedIn',
          url: 'https://www.linkedin.com/in/teststudent-p001',
        },
      ],
      interests: ['Competitive programming', 'Web development', 'Open source'],
      completeness: 80,
    });
  });

  it('maps portfolio links given as strings or objects', () => {
    const d = sample('passportProfile');
    d.links.portfolio = [
      { title: 'Expense tracker', url: 'https://x.dev/et' },
    ] as never;
    d.links.website = 'https://me.dev';
    expect(toPassportProfile(d).links.slice(2)).toEqual([
      { key: 'website', label: 'Website', url: 'https://me.dev' },
      { key: 'portfolio-0', label: 'Expense tracker', url: 'https://x.dev/et' },
    ]);
    d.links.portfolio = ['https://y.dev'] as never;
    expect(toPassportProfile(d).links[3]).toMatchObject({
      label: 'Portfolio',
      url: 'https://y.dev',
    });
  });

  it('maps verified and self-reported skills', () => {
    expect(toPassportSkillChips(sample('passportSkills'))).toEqual({
      verified: [
        {
          id: 'c_programming',
          name: 'C Programming',
          level: 'level 2',
          achievementId: '2',
        },
      ],
      selfReported: [
        {
          id: 'git-github',
          name: 'Git & GitHub',
          level: 'Intermediate',
          achievementId: null,
        },
        {
          id: 'html-css',
          name: 'HTML & CSS',
          level: 'Intermediate',
          achievementId: null,
        },
        {
          id: 'python',
          name: 'Python',
          level: 'Beginner',
          achievementId: null,
        },
      ],
    });
    expect(skillChipsFromMe(sample('passport')).verified).toEqual([
      expect.objectContaining({ id: 'c_programming', level: 'level 2' }),
    ]);
  });

  it('maps the skill-level achievement (id 2)', () => {
    expect(toAchievementDetail(sample('passportAchievement'))).toEqual({
      id: '2',
      title: 'C Programming: level 2',
      category: 'Skill level',
      status: 'verified',
      statusLabel: 'Verified',
      source: 'IST Quest',
      issuer: 'IST Quest',
      dates: '2 Dec 2026',
      verifiedOn: '2 Dec 2026',
      submittedOn: null,
      description: null,
      contribution: null,
      role: null,
      outcome: 'Completed',
      facts: [
        { label: 'Skill', value: 'C Programming' },
        { label: 'Level', value: '2 · Intermediate' },
        { label: 'Framework', value: '2026.1' },
      ],
      evidence: [
        {
          id: '2',
          kind: 'record',
          label: 'Recorded by IST Quest',
          url: null,
          mime: null,
          size: null,
        },
      ],
      reviews: [],
      history: [
        { revision: 1, source: 'Added automatically', date: '2 Dec 2026' },
      ],
      canEdit: false,
      canSubmit: false,
      canRequestCorrection: true,
      version: expect.any(Number),
      form: expect.objectContaining({
        category: 'skill_level',
        issuer: 'IST Quest',
        endDate: '2026-12-02',
        link: '',
      }),
    });
  });

  it('maps a submitted achievement with files, links and reviews', () => {
    const item = sample('achievements').items.find(a => a.id === 4)!;
    const d = {
      ...sample('passportAchievement'),
      ...item,
      description: 'Ran weekly sessions.',
      details: { team_size: 5, club_id: 3 },
      evidence: [
        {
          id: 90,
          kind: 'file',
          label: 'Certificate',
          url: null,
          file_name: 'certificate.pdf',
          mime: 'application/pdf',
          size_bytes: 48213,
          scan_status: 'clean',
          created_at: item.created_at,
        },
        {
          id: 91,
          kind: 'url',
          label: null,
          url: 'https://club.example/team',
          file_name: null,
          mime: null,
          size_bytes: null,
          scan_status: 'not_applicable',
          created_at: item.created_at,
        },
      ],
      reviews: [
        {
          id: 7,
          decision: 'request_changes',
          reason: 'Add the letter.',
          decided_at: '2026-12-13T06:00:00Z',
        },
        // assigned, not decided yet: not shown
        { id: 8, decision: 'pending', reason: null, decided_at: null },
      ],
      can_edit: true,
      can_request_correction: false,
    };
    const a = toAchievementDetail(d);
    expect(a).toMatchObject({
      status: 'submitted',
      statusLabel: 'Submitted',
      category: 'Leadership / club role',
      source: 'Student submission',
      issuer: 'CodeChef Campus Chapter, Test Campus Pune',
      dates: 'From 5 Oct 2026',
      verifiedOn: null,
      submittedOn: '12 Dec 2026',
      role: 'Technical lead',
      outcome: 'Selected',
      description: 'Ran weekly sessions.',
      facts: [{ label: 'Team size', value: '5' }],
      canEdit: true,
      canRequestCorrection: false,
      form: expect.objectContaining({
        role: 'Technical lead',
        outcome: 'selection',
        description: 'Ran weekly sessions.',
      }),
    });
    expect(a.evidence).toEqual([
      expect.objectContaining({
        kind: 'file',
        label: 'Certificate',
        size: 'certificate.pdf · 47 KB',
      }),
      expect.objectContaining({
        kind: 'link',
        label: 'club.example/team',
        url: 'https://club.example/team',
      }),
    ]);
    expect(a.reviews).toEqual([
      {
        id: '7',
        decision: 'Changes requested',
        note: 'Add the letter.',
        date: '13 Dec 2026',
      },
    ]);
  });

  it('knows under_review and withdrawn, and a missing category', () => {
    const base = sample('passportAchievement');
    const label = (status: string) =>
      toAchievementDetail({ ...base, status }).statusLabel;
    expect(label('under_review')).toBe('In review');
    expect(label('withdrawn')).toBe('Withdrawn');
    expect(toAchievementDetail({ ...base, category: null })).toMatchObject({
      category: 'Achievement',
      form: { category: '' },
    });
  });

  it('keeps a claim under review in the Passport list as pending', () => {
    const me = sample('passport');
    const rows = toAchievementRows({
      ...me,
      pending: me.pending.map(a => ({ ...a, status: 'under_review' })),
    });
    expect(rows.find(r => r.achievementId === '4')).toMatchObject({
      pending: true,
      date: 'Pending',
      detail: expect.stringContaining('waiting for IST to check'),
    });
  });

  it('formats date ranges', () => {
    const d = sample('passportAchievement');
    d.start_date = '2026-11-22';
    d.end_date = '2026-11-23';
    expect(toAchievementDetail(d).dates).toBe('22 Nov – 23 Nov 2026');
    d.start_date = '2025-12-30';
    expect(toAchievementDetail(d).dates).toBe('30 Dec 2025 – 23 Nov 2026');
    d.start_date = null;
    d.end_date = null;
    expect(toAchievementDetail(d).dates).toBeNull();
  });

  it('links Passport rows to their achievement', () => {
    expect(
      toAchievementRows(sample('passport')).map(r => r.achievementId),
    ).toEqual(['3', '1', '4']);
  });

  it('adds the profile and skills to the Passport', () => {
    const pp = toPassport(sample('passport'), [], null, {
      profile: sample('passportProfile'),
      skills: sample('passportSkills'),
    });
    expect(pp.profile?.completeness).toBe(80);
    expect(pp.skillChips.selfReported).toHaveLength(3);
    expect(toPassport(sample('passport'), [], null).profile).toBeNull();
  });

  it('helpers', () => {
    expect(humanize('changes_requested')).toBe('Changes requested');
    expect(
      evidenceDataUri({
        data_base64: 'QUJD',
        mime: 'image/png',
        file_name: 'a',
      }),
    ).toBe('data:image/png;base64,QUJD');
  });
});
