import { sample } from '@services/api/quest/__samples__';
import {
  applyState,
  humanise,
  toGithubStatus,
  toIcpcOverview,
  toInterview,
  toProgramDetail,
  toProgramStatus,
  toPrograms,
} from '../programs.mappers';

describe('status words', () => {
  it('humanises server statuses', () => {
    expect(humanise('shortlisted')).toBe('Shortlisted');
    expect(humanise('submitted')).toBe('Submitted');
    expect(humanise('applications_open')).toBe('Applications open');
    expect(humanise('screening')).toBe('Screening');
    expect(humanise('results_published')).toBe('Results published');
    expect(humanise(null)).toBe('');
  });

  it('maps application statuses', () => {
    expect(toProgramStatus(null)).toBeNull();
    expect(toProgramStatus({ status: 'selected', submitted_at: null })).toBe(
      'enrolled',
    );
    expect(toProgramStatus({ status: 'shortlisted', submitted_at: null })).toBe(
      'screening',
    );
    expect(toProgramStatus({ status: 'rejected', submitted_at: null })).toBe(
      null,
    );
  });
});

describe('toPrograms (GET /quest/programs)', () => {
  it('maps the 4 programs of the sample', () => {
    const s = sample('programs');
    const list = toPrograms(s.items, s.server_time!);
    expect(list.map(p => [p.id, p.sourceId, p.status])).toEqual([
      ['gsoc', 2, 'enrolled'],
      ['icpc', 3, 'screening'],
      ['gsoc-4', 4, null],
      ['icpc-5', 5, 'screening'],
    ]);
    // only gsoc-4 takes applications now (icpc-5 closed on 10 Dec)
    expect(list.map(p => p.applyState)).toEqual([
      'closed',
      'open',
      'open',
      'closed',
    ]);
    expect(list[0]).toMatchObject({ week: 4, weeks: 12 });
    expect(list[1].applicationLabel).toBe('Submitted');
    expect(list[2]).toMatchObject({
      start: 'Apply by Sun, 27 Dec',
      seats: '20 seats left',
    });
  });
});

describe('toProgramDetail (GET /quest/programs/{id})', () => {
  it('GSoC mentee: mentor, milestones, report weeks, review, PR', () => {
    const d = toProgramDetail(sample('programGsoc'));
    expect(d).toMatchObject({
      kind: 'gsoc',
      typeLabel: 'GSoC preparation',
      statusLabel: 'Active',
      isMentee: true,
      canApply: false,
      canReport: true,
      canAddPullRequest: true,
      dates: '23 Nov 2026 to 15 Feb 2027',
      seats: '14 seats left',
    });
    expect(d.mentor).toEqual({
      name: 'Ethan External Mentor',
      initials: 'EE',
      since: 'Since 23 Nov',
    });
    expect(d.milestones).toHaveLength(5);
    expect(d.milestones[0]).toMatchObject({
      title: 'Set up the project and make a first contribution',
      statusLabel: 'Approved',
      scope: 'Yours',
      due: 'Due Fri, 4 Dec',
    });
    expect(d.milestones.find(m => m.id === '8')?.scope).toBe('Whole cohort');
    expect(d.reportWeeks[0]).toMatchObject({
      week: '2026-W51',
      label: '14 to 20 Dec',
      statusLabel: null,
    });
    expect(d.reportWeeks[2].label).toBe('30 Nov to 6 Dec');
    expect(d.reports[0]).toMatchObject({
      week: '2026-W50',
      statusLabel: 'Submitted',
      hours: 7.5,
      canEdit: true,
      sent: 'Sent Sun, 13 Dec',
    });
    expect(d.reviews[0]).toMatchObject({
      rating: 4,
      mentor: 'Ethan External Mentor',
      title: 'Milestone review · 13 Dec',
      canRespond: true,
      response: null,
    });
    expect(d.pullRequests[0]).toMatchObject({
      ref: 'ist-demo/events-core#231',
      stateLabel: 'Merged',
      verification: null,
      diff: '+6 −1',
    });
  });

  it('ICPC shortlisted: stages, interview open, answers under questions', () => {
    const d = toProgramDetail(sample('programIcpc'));
    expect(d.stages).toEqual([
      { label: 'Qualifier contest', note: 'Results published', state: 'done' },
      { label: 'Coach interview', note: 'Open', state: 'current' },
    ]);
    expect(d.interviewOpen).toBe(true);
    expect(d.applyNote).toBe('Applications closed 10 Dec');
    expect(d.application).toMatchObject({
      statusLabel: 'Shortlisted',
      submitted: 'Sent 6 Dec 2026',
    });
    expect(d.application?.answers[1]).toEqual({
      question: 'Which topics do you want the coaches to help you with?',
      answer: 'Dynamic programming on trees and segment trees.',
    });
  });

  it('open GSoC program: can apply to 2 questions', () => {
    const d = toProgramDetail(sample('programOpen'));
    expect(d.canApply).toBe(true);
    expect(d.questions).toHaveLength(2);
    expect(d.application).toBeNull();
    expect(d.isMentee).toBe(false);
    expect(d.statusLabel).toBe('Applications open');
  });

  it('past the close date: no apply form, even if the server still allows it', () => {
    const open = sample('programOpen');
    const d = toProgramDetail(
      {
        ...open,
        can_apply: true,
        applications_close_at: '2026-12-01T00:00:00+00:00',
      },
      '2026-12-15T00:00:00+00:00',
    );
    expect(d.applyState).toBe('closed');
    expect(d.canApply).toBe(false);
  });
});

describe('applyState', () => {
  const now = '2026-12-15T00:00:00+00:00';
  const w = (
    status: string,
    open: string | null = null,
    close: string | null = null,
  ) => ({ status, applications_open_at: open, applications_close_at: close });

  it('open inside the window', () => {
    expect(
      applyState(
        w('applications_open', '2026-12-01T00:00:00Z', '2026-12-20T00:00:00Z'),
        now,
      ),
    ).toBe('open');
  });
  it('closed once the close time has passed, whatever the status', () => {
    expect(
      applyState(w('applications_open', null, '2026-12-10T00:00:00Z'), now),
    ).toBe('closed');
  });
  it('closed when the program has moved on', () => {
    expect(applyState(w('screening'), now)).toBe('closed');
    expect(applyState(w('active'), now)).toBe('closed');
  });
  it('later before the window opens', () => {
    expect(
      applyState(w('applications_open', '2026-12-20T00:00:00Z'), now),
    ).toBe('later');
    expect(applyState(w('upcoming'), now)).toBe('later');
  });
});

describe('toIcpcOverview (GET /quest/icpc)', () => {
  it('maps metrics, cohorts, teams, contests, upsolve and official events', () => {
    const d = toIcpcOverview(sample('icpc'));
    expect(d.isIcpcStudent).toBe(false);
    expect(d.stats).toEqual([
      { value: '5', label: 'Problems solved' },
      { value: '0', label: 'Hard solved' },
      { value: '42.9%', label: 'First-try accuracy' },
      { value: '7', label: 'Active days (30d)' },
    ]);
    expect(d.cohorts[0]).toMatchObject({
      id: '5',
      statusLabel: 'Shortlisted',
      season: '2027',
      closes: 'Applications close Thu, 10 Dec',
      stages: 'Qualifier contest → Coach interview',
      canApply: false,
    });
    expect(d.cohorts[1].stages).toBe(
      'Qualifier: Weekly Contest #2 → Take-home problem set → Coach interview',
    );
    expect(d.teams[0]).toEqual({
      id: '1',
      name: 'Stack Smashers',
      line: '2 members · Forming · 1 invite pending',
    });
    expect(d.contests.map(c => c.line)).toEqual([
      'Registration open',
      'Rank #2 · solved 1',
      'Running',
      'Rank #2 · solved 2',
      'Rank #1 · solved 1',
    ]);
    expect(d.upsolve[0]).toMatchObject({
      title: 'November Warm-up · B',
      statusLabel: 'Assigned',
      due: 'Due Thu, 17 Dec',
      problemId: '5',
    });
    expect(d.official[0]).toMatchObject({
      line: '2026-27 · Online preliminary',
      deadline: 'Register by Sun, 3 Jan',
      url: 'https://icpc.global/',
    });
  });
});

describe('interview and GitHub', () => {
  it('maps the interview sample (no slots yet)', () => {
    expect(toInterview(sample('interview'))).toMatchObject({
      title: 'Coach interview',
      window: 'Book by Fri, 25 Dec',
      canBook: true,
      cutoffHours: 12,
      slots: [],
      booking: null,
      blockers: [],
    });
  });

  it('maps a booking and slots; changes close before the cutoff', () => {
    const dto = sample('interview');
    dto.slots = [
      { id: 1, starts_at: '2026-12-18T11:00:00+00:00', seats_left: 0 },
      { id: 2, starts_at: '2026-12-19T11:00:00+00:00', mode: 'online' },
    ];
    dto.my_booking = {
      id: 3,
      slot_id: 3,
      starts_at: '2026-12-15T20:00:00+00:00',
      meeting_url: 'https://meet.example/x',
    };
    const d = toInterview(dto);
    expect(d.slots.map(s => [s.id, s.full, s.seats])).toEqual([
      [1, true, '0 places left'],
      [2, false, ''],
    ]);
    expect(d.slots[1].mode).toBe('Online');
    // 5.4 hours before the slot, cutoff 12 hours
    expect(d.booking).toMatchObject({
      slotId: 3,
      canChange: false,
      meetingUrl: 'https://meet.example/x',
    });
  });

  it('maps /me/github', () => {
    expect(toGithubStatus(sample('github'))).toEqual({
      configured: false,
      account: null,
      accountUrl: null,
    });
  });
});
