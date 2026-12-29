import { sample } from '@services/api/quest/__samples__';
import { toTaskSubmission } from '../mentor.api';
import {
  stamp,
  toMentorOverview,
  toQuestionThread,
  toTaskThread,
} from '../mentor.mappers';

const NOW = Date.parse('2026-12-14T10:30:00+00:00');

describe('mentor mappers (real /quest/mentor sample)', () => {
  it('formats times relative to today in India time', () => {
    expect(stamp('2026-12-14T03:30:38+00:00', NOW)).toBe('Today, 9:00 AM');
    expect(stamp('2026-12-13T10:30:38+00:00', NOW)).toBe('Yesterday, 4:00 PM');
  });

  it('maps the mentor, tasks and questions', () => {
    const o = toMentorOverview(sample('mentor'), NOW);
    expect(o.mentor).toMatchObject({ firstName: 'Ethan', initials: 'EE' });
    const byId = Object.fromEntries(o.threads.map(t => [t.id, t]));
    // task 2 has a question thread (q-1, about the task) with an unread reply
    expect(byId['task-2']).toMatchObject({
      type: 'task',
      serverId: 2,
      status: 'changes',
      subtitle: 'Open-source task',
      questionId: 1,
      unread: true,
      canSubmit: true,
      full: false,
    });
    expect(byId['task-1'].canSubmit).toBe(false);
    expect(byId['task-1'].status).toBe('done');
    expect(byId['task-4'].status).toBe('todo');
    expect(byId['q-1']).toMatchObject({ status: 'answered', unread: true });
    expect(byId['q-2'].status).toBe('waiting');
    expect(byId['q-3'].status).toBe('solved');
    expect(byId['q-3'].messages[0].text).toBe('2 earlier messages');
  });

  it('meetings: joinable, planned and past; older servers have none', () => {
    const base = sample('mentor').meetings![0];
    const o = toMentorOverview(
      {
        ...sample('mentor'),
        milestones: undefined,
        meetings: [
          { ...base, upcoming: true, meeting_url: 'https://meet.test/a' },
          { ...base, status: 'rescheduled', upcoming: true },
          { ...base, status: 'on_hold' },
        ],
      },
      NOW,
    );
    expect(o.meetings.map(m => [m.status, m.joinUrl])).toEqual([
      ['Planned', 'https://meet.test/a'],
      ['Moved', null],
      ['On hold', null],
    ]);
    expect(o.milestones).toEqual([]);
  });

  it('an assignment is completed by `done`, or by its status', () => {
    const a = sample('mentor').assignments[0];
    const done = (progress: Partial<typeof a.progress>) =>
      toMentorOverview({
        ...sample('mentor'),
        assignments: [{ ...a, progress: { ...a.progress, ...progress } }],
      }).assignments[0].done;
    expect(done({ done: true })).toBe(true);
    expect(done({ status: 'completed' })).toBe(true);
    expect(done({})).toBe(false);
  });

  it('works without a mentor', () => {
    const o = toMentorOverview({ ...sample('mentor'), mentor: null }, NOW);
    expect(o.mentor.name).toBe('No mentor yet');
  });
});

describe('full mentor threads (real question 1 and task 2 samples)', () => {
  it('a question has every message, oldest first', () => {
    const t = toQuestionThread(sample('mentorQuestion'), NOW);
    expect(t).toMatchObject({
      id: 'q-1',
      serverId: 1,
      questionId: 1,
      status: 'answered',
      unread: true,
      full: true,
    });
    expect(t.messages.map(m => m.from)).toEqual(['me', 'mentor']);
    expect(t.messages[0]).toMatchObject({
      id: 'm-4',
      time: 'Yesterday, 6:00 PM',
    });
  });

  it('a task interleaves versions sent, reviews and messages by time', () => {
    const t = toTaskThread(sample('mentorTask'), NOW);
    expect(t).toMatchObject({
      id: 'task-2',
      questionId: 1,
      canSubmit: true,
      unread: true,
      full: true,
      status: 'changes',
    });
    expect(t.messages.map(m => [m.from, m.text.slice(0, 20)])).toEqual([
      ['system', 'Version 1 sent for r'],
      ['me', 'Converted the start '],
      ['mentor', 'The fix works, but p'],
      ['me', 'You asked for a test'],
      ['mentor', 'Pass a fixed datetim'],
    ]);
  });

  it('a task sent from the reply box: the text is the note, its first link the link', () => {
    expect(
      toTaskSubmission('Done, see https://github.com/x/y/pull/3. Thanks'),
    ).toEqual({
      note: 'Done, see https://github.com/x/y/pull/3. Thanks',
      link: 'https://github.com/x/y/pull/3',
    });
    expect(toTaskSubmission('Added the test')).toEqual({
      note: 'Added the test',
    });
  });
});
