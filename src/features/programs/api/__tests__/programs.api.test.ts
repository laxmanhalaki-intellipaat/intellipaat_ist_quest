import { http, HttpResponse } from 'msw';
import { resetQuestMock } from '@services/api/quest/questMock';
import { server } from '@test/msw/server';
import { programsApi } from '../programs.api';

beforeEach(() => resetQuestMock());

describe('programsApi', () => {
  it('apply posts the answers keyed by question index', async () => {
    let body: unknown = null;
    server.use(
      http.post('*/quest/programs/4/apply', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          { application: { id: 9, status: 'submitted' }, replayed: false },
          { status: 201 },
        );
      }),
    );
    await programsApi.apply('4', [' Django ', 'github.com/me']);
    expect(body).toEqual({ answers: { '0': 'Django', '1': 'github.com/me' } });
  });

  it('GSoC dashboard from /quest/programs, the cohort detail and /quest/mentor', async () => {
    const d = await programsApi.getGsoc();
    expect(d).toMatchObject({
      programId: '2',
      week: 4,
      weeks: 12,
      statusLabel: 'On track',
    });
    expect(d.mentor.name).toBe('Ethan External Mentor');
    expect(d.taskColumns.map(c => c.tasks.length)).toEqual([3, 0, 1]);
    // week 51 has no report yet: first in "This week"
    expect(d.thisWeek[0]).toMatchObject({
      action: 'report',
      subtitle: 'Due Tue, 22 Dec',
    });
    expect(d.stats).toEqual([
      { value: '1', label: 'PRs merged' },
      { value: '1', label: 'Tasks done' },
      { value: '4/5', label: 'Last review' },
    ]);
    expect(d.detail.reviews).toHaveLength(1);
  });

  it('weekly report, PR and review response round-trip through the API', async () => {
    const report = await programsApi.submitReport('2', {
      week: '2026-W51',
      done: 'Fixed #214',
      next: 'Second issue',
      hours: 5,
    });
    expect(report).toMatchObject({
      week: '2026-W51',
      statusLabel: 'Submitted',
    });
    const pr = await programsApi.addPullRequest(
      '2',
      'https://github.com/ist-demo/events-core/pull/240',
    );
    expect(pr).toMatchObject({
      ref: 'ist-demo/events-core#240',
      verification: 'Pending check',
    });
    const review = await programsApi.respondToReview('1', 'acknowledged');
    expect(review.response?.label).toBe('Acknowledged');
    expect(review.canRespond).toBe(false);
  });
});
