import { sample } from '@services/api/quest/__samples__';
import {
  exerciseMeta,
  htmlToBlocks,
  ledgerDate,
  mapBoard,
  mapExercise,
  mapHome,
  mapJourney,
  mapLedger,
  mapQuiz,
  mapSubject,
  nextExercise,
  youtubeWatchUrl,
} from '../learnPath.mappers';

// Data: real /lp/* samples from the test server (15 Dec)
describe('learnPath mappers', () => {
  it('maps the dashboard', () => {
    const h = mapHome(sample('lpDashboard'));
    expect(h.level).toEqual({
      number: 2,
      title: 'Explorer',
      currentXp: 13,
      requiredXp: 150,
      progress: 13 / 150,
    });
    expect(h.totalXp).toBe(113);
    expect(h.weeklyXp).toBe(48);
    expect(h.streak).toEqual({ current: 3, best: 3 });
    expect(h.next).toEqual({
      id: 4,
      title: 'Think Python: Chapters 1 and 2',
      minutes: 30,
      xp: 20,
    });
    expect(h.currentSubject?.name).toBe('Python Foundations');
    // "Advanced" has no exercises: hidden
    expect(h.currentSubject?.difficulties.map(d => d.name)).toEqual([
      'Getting started',
      'Building blocks',
    ]);
    expect(h.badges).toEqual([{ name: 'Century Club', color: '#DD672A' }]);
    expect(h.nextBadges[0].progressLabel).toBe('3 of 7 streak days');
    expect(h.rankLine).toBe("You're #2 of 3 this semester · top 67%");
    expect(h.comeback).toBeNull();
  });

  it('reads the comeback offer amount', () => {
    const d = sample('lpDashboard');
    d.comebackOffer = { xpAmount: 30 };
    expect(mapHome(d).comeback).toEqual({ xp: 30, message: null });
  });

  it('maps the journey with lock messages', () => {
    const j = mapJourney(sample('lpJourney'));
    expect(j.path?.name).toBe('Year 1 Programming Path');
    expect(j.subjects.map(s => [s.name, s.locked, s.lockMessage])).toEqual([
      ['Python Foundations', false, null],
      [
        'Data Structures in Python',
        true,
        'Complete "Python Foundations" first',
      ],
      ['SQL and Databases', true, 'Complete "Data Structures in Python" first'],
    ]);
  });

  it('numbers the levels as the server does, gaps included', () => {
    const d = sample('lpJourney');
    expect(mapJourney(d).subjects.map(l => l.no)).toEqual([1, 2, 3]);
    const gaps = mapJourney({
      ...d,
      mainFlow: [{ ...d.mainFlow[0], no: 2 }],
      branches: [d.mainFlow[1]],
    });
    expect(gaps.subjects.map(l => [l.no, l.extra])).toEqual([
      [2, false],
      [2, true],
    ]);
  });

  it('a student without a skill has no path', () => {
    expect(
      mapJourney({ path: null, mainFlow: [], branches: [], message: 'None' }),
    ).toEqual({ path: null, subjects: [] });
  });

  it('the next exercise is a skipped one only when nothing else is left', () => {
    const s = mapSubject(sample('lpSubject'));
    expect(nextExercise(s)?.id).toBe(4);
    const [first] = s.levels;
    const only = (statuses: ('done' | 'todo' | 'skipped')[]) => ({
      ...s,
      levels: [
        {
          ...first,
          exercises: statuses.map((status, i) => ({
            ...first.exercises[0],
            id: i,
            status,
          })),
        },
      ],
    });
    expect(nextExercise(only(['skipped', 'todo']))?.id).toBe(1);
    expect(nextExercise(only(['done', 'skipped']))?.id).toBe(1);
    expect(nextExercise(only(['done']))).toBeUndefined();
  });

  it('maps a subject: levels, lock reason, exercise status', () => {
    const s = mapSubject(sample('lpSubject'));
    expect(s.levels).toHaveLength(2);
    expect(s.levels[0].exercises.map(e => [e.kind, e.status])).toEqual([
      ['video', 'done'],
      ['text', 'done'],
      ['mcq', 'done'],
      ['pdf', 'todo'],
    ]);
    expect(s.levels[1]).toMatchObject({
      locked: true,
      lockMessage: 'Complete all Getting started exercises first',
    });
    expect(s.levels[1].exercises.every(e => e.status === 'locked')).toBe(true);
  });

  it('maps a PDF exercise: text kept, the PDF link left to its own button', () => {
    const e = mapExercise(sample('lpExercise'));
    expect(e.kind).toBe('pdf');
    expect(e.pdfUrl).toBe(
      'https://greenteapress.com/thinkpython2/thinkpython2.pdf',
    );
    expect(e.content).toEqual([
      {
        type: 'text',
        text: expect.stringMatching(
          /^Read chapter 1 .*Think Python, 2nd edition, by Allen B\. Downey\. The book is free to read and share\.$/,
        ),
      },
    ]);
  });

  it('turns a YouTube iframe into a watch link', () => {
    const e = mapExercise(sample('lpExerciseVideo'));
    expect(e.content[0].type).toBe('text');
    expect(e.content[1]).toEqual({
      type: 'video',
      title: 'Python for Beginners (Programming with Mosh)',
      url: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
    });
    expect(youtubeWatchUrl('https://youtu.be/abcdefg')).toBe(
      'https://www.youtube.com/watch?v=abcdefg',
    );
  });

  it('parses links and entities in HTML', () => {
    expect(
      htmlToBlocks(
        '<p>Tom &amp; Jerry &#8211; see <a href="https://x.org/a">the notes</a>.</p><ul><li>One</li></ul><p><a href="/rel">relative</a></p>',
      ),
    ).toEqual([
      { type: 'text', text: 'Tom & Jerry – see the notes.' },
      { type: 'link', label: 'the notes', url: 'https://x.org/a' },
      { type: 'text', text: 'One' },
      { type: 'text', text: 'relative' },
    ]);
    expect(htmlToBlocks('<p><a href="https://x.org/b">Open</a></p>')).toEqual([
      { type: 'link', label: 'Open', url: 'https://x.org/b' },
    ]);
  });

  it('maps a submitted quiz', () => {
    const q = mapQuiz(sample('lpQuiz'));
    expect(q.result).toEqual({ correct: 4, total: 5, percent: 80, xp: 48 });
    expect(q.questions[3]).toMatchObject({
      selected: [3],
      correct: [1],
      isCorrect: false,
    });
    expect(q.questions[4].multiple).toBe(true);
  });

  it('maps the ledger with India-time dates', () => {
    const l = mapLedger(sample('lpLedger'));
    expect(l.total).toBe(113);
    expect(l.entries[0]).toMatchObject({
      amount: 48,
      label: 'Exercise completed',
      detail: 'Quiz: Python Basics',
      date: '14 Dec · 11:35 AM',
    });
    expect(ledgerDate('bad')).toBe('bad');
  });

  it('maps the leaderboards', () => {
    const o = mapBoard(sample('lpOverall'));
    expect(o.summary).toBe('#2 of 3 · 223 XP to #1');
    expect(o.title).toBe('Semester · Year 1');
    expect(o.rows.find(r => r.isMe)?.name).toBe('Test Student');
    const w = mapBoard(sample('lpWeekly'));
    expect(w).toMatchObject({
      title: 'This Week',
      rangeLabel: '14 Dec – 20 Dec',
      canGoBack: true,
      canGoForward: false,
      summary: '#1 of 3 · 8 XP ahead of #2',
    });
  });

  it('formats exercise meta', () => {
    expect(exerciseMeta(30, 20)).toBe('~30 min · +20 XP');
    expect(exerciseMeta(0, 20)).toBe('+20 XP');
  });
});
