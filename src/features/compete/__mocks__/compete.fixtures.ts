import type {
  CompeteOverview,
  ContestResult,
  ContestRoom,
} from '../models/compete.types';

/** Prototype sample data (IST-Quest-Platform-v6.html: CO, V.compete, V.room, V.results, V.hack). */
export const LIVE_CONTEST_ID = 'icpc14';

export function buildOverview(): CompeteOverview {
  return {
    live: {
      id: LIVE_CONTEST_ID,
      title: 'Weekly ICPC Drill #14',
      team: 'Byte Brigade',
      solved: 2,
      total: 5,
      secondsLeft: 6138,
    },
    contests: [
      {
        id: 'c2',
        kind: 'contest',
        title: 'IST Code Sprint: December',
        format: 'Solo · 2 hours · 6 problems',
        when: 'Sat, 12 Dec · 10:00 AM IST',
        note: 'Registration closes Fri',
        capacity: { taken: 412, total: 600 },
        opensLater: false,
        closed: false,
        registered: false,
      },
      {
        id: 'c4',
        kind: 'contest',
        title: 'SQL Speed Cup',
        format: 'Solo · 45 minutes',
        when: 'Opens 15 Dec IST',
        note: 'Registration opens 10 Dec',
        capacity: null,
        opensLater: true,
        closed: false,
        registered: false,
      },
      {
        id: 'c6',
        kind: 'contest',
        title: 'ICPC Practice Cup',
        format: 'Teams of 3 · 3 hours',
        when: 'Sun, 13 Dec · 2:00 PM IST',
        note: 'Full · waitlist open',
        capacity: { taken: 120, total: 120 },
        opensLater: false,
        closed: false,
        registered: false,
      },
    ],
    hackathons: [],
    results: [
      {
        contestId: 'nov-sprint',
        title: 'November Code Sprint',
        meta: '28 Nov · Solo',
        rank: '23rd of 540',
        final: false,
        status: 'Results not final yet',
      },
      {
        contestId: 'icpc13',
        title: 'Weekly ICPC Drill #13',
        meta: '30 Nov · Team',
        rank: '7th of 38',
        final: true,
        status: 'Final · added to Passport',
      },
      {
        contestId: 'icpc12',
        title: 'Weekly ICPC Drill #12',
        meta: '23 Nov · Team',
        rank: '11th of 36',
        final: true,
        status: 'Final · added to Passport',
      },
    ],
    teamContests: [],
    contextTitles: {},
  };
}

export function buildRoom(contestId: string): ContestRoom {
  const s = (minute: number, wrongTries: number) =>
    ({ kind: 'solved', minute, wrongTries } as const);
  const f = (tries: number) => ({ kind: 'failed', tries } as const);
  const z = (count: number) => ({ kind: 'pending', count } as const);
  const n = { kind: 'none' } as const;
  const rows: [
    string,
    number,
    number,
    ContestRoom['standings'][number]['cells'],
  ][] = [
    ['Null Pointers', 4, 212, [s(12, 0), s(25, 1), s(61, 0), s(74, 1), z(1)]],
    ['Segment Tree Society', 3, 145, [s(9, 0), s(40, 0), s(76, 1), f(2), n]],
    ['Off by One', 3, 188, [s(20, 1), s(47, 0), s(81, 2), z(1), n]],
    ['Byte Brigade', 2, 72, [s(14, 0), s(38, 1), f(2), n, n]],
    ['Recursion Ravens', 2, 96, [s(22, 0), s(54, 1), n, f(1), n]],
    ['Heap Hooligans', 2, 131, [s(35, 1), s(76, 0), f(3), n, n]],
    ['Stack Smashers', 1, 41, [s(41, 0), f(2), n, n, n]],
  ];
  return {
    id: contestId,
    title: 'Weekly ICPC Drill #14',
    team: 'Byte Brigade',
    members: ['Aarav', 'Meera', 'Rohan'],
    secondsLeft: 6138,
    ruleSummary:
      'Solve as many problems as you can. Fewer wrong tries means a better rank. Each wrong try adds 20 minutes.',
    rule: 'Teams are ranked by problems solved, then by total time. Time for a solved problem is when you solved it plus 20 minutes for each wrong try before that.',
    problems: [
      {
        letter: 'A',
        problemId: '1',
        title: 'Gate Pass Validator',
        state: 'solved',
        detail: 'Solved at 14 min',
      },
      {
        letter: 'B',
        problemId: '2',
        title: 'Bus Stop Intervals',
        state: 'solved',
        detail: 'Solved at 38 min · 1 wrong try',
      },
      {
        letter: 'C',
        problemId: '4',
        title: 'Lab Network Repair',
        state: 'tried',
        detail: '2 wrong tries · keep going',
      },
      {
        letter: 'D',
        problemId: '6',
        title: 'Hostel Mess Rotation',
        state: 'new',
        detail: 'Not opened',
      },
      {
        letter: 'E',
        problemId: '11',
        title: 'Campus Wi-Fi Towers',
        state: 'new',
        detail: 'Not opened',
      },
    ],
    scoreboardPaused: true,
    standings: rows.map(([team, solved, time, cells], i) => ({
      rank: i + 1,
      team,
      solved,
      time,
      isYou: team === 'Byte Brigade',
      cells,
    })),
    freezeNote:
      'Frozen at 60 min left · results stay provisional until reviewed',
  };
}

export function buildResult(contestId: string): ContestResult {
  if (contestId === 'nov-sprint') {
    return {
      contestId,
      headline: 'You placed 23rd of 540',
      subtitle: 'November Code Sprint · 28 November · solo',
      final: false,
      stats: [
        { value: '640 / 900', label: 'Points' },
        { value: '5 of 6', label: 'Problems solved' },
        { value: 'Top 5%', label: 'Of all students' },
      ],
      problems: [
        { title: 'Roll Call', topic: 'Arrays', max: 100, got: 100 },
        { title: 'Fee Splitter', topic: 'Math', max: 120, got: 120 },
        { title: 'Seat Swap', topic: 'Greedy', max: 140, got: 140 },
        { title: 'Club Elections', topic: 'Hashing', max: 160, got: 160 },
        { title: 'Exam Clash', topic: 'Graphs', max: 180, got: 120 },
        {
          title: 'Library Paths',
          topic: 'Dynamic programming',
          max: 200,
          got: 0,
        },
      ],
      weakNote: 'Graphs and dynamic programming cost you the most points.',
      timeline: [
        { title: 'Contest ended', detail: '28 Nov', state: 'done' },
        { title: 'Results published', detail: 'Not final yet', state: 'done' },
        { title: 'Appeals close', detail: 'Tomorrow, 11:59 PM', state: 'now' },
        {
          title: 'Final result in your Passport',
          detail: 'After review',
          state: 'next',
        },
      ],
      appealOptions: ['Exam Clash', 'Library Paths', 'My overall rank'],
    };
  }
  const drill13 = contestId === 'icpc13';
  return {
    contestId,
    headline: drill13
      ? 'Your team placed 7th of 38'
      : 'Your team placed 11th of 36',
    subtitle: drill13
      ? 'Weekly ICPC Drill #13 · 30 November · Byte Brigade'
      : 'Weekly ICPC Drill #12 · 23 November · Byte Brigade',
    final: true,
    stats: [
      { value: drill13 ? '3 of 5' : '2 of 5', label: 'Problems solved' },
      { value: drill13 ? '164 min' : '118 min', label: 'Total time' },
      { value: drill13 ? 'Top 20%' : 'Top 31%', label: 'Of all teams' },
    ],
    problems: [
      { title: 'Ticket Counter', topic: 'Simulation', max: 1, got: 1 },
      { title: 'Ring Road', topic: 'Graphs', max: 1, got: 1 },
      { title: 'Library Slots', topic: 'Greedy', max: 1, got: drill13 ? 1 : 0 },
      { title: 'Server Logs', topic: 'Hashing', max: 1, got: 0 },
      { title: 'Grid Paths', topic: 'Dynamic programming', max: 1, got: 0 },
    ],
    weakNote: null,
    timeline: [
      {
        title: 'Contest ended',
        detail: drill13 ? '30 Nov' : '23 Nov',
        state: 'done',
      },
      { title: 'Results published', detail: 'Final', state: 'done' },
      { title: 'Appeals closed', detail: 'No changes', state: 'done' },
      {
        title: 'Added to your Passport',
        detail: drill13 ? '1 Dec' : '24 Nov',
        state: 'done',
      },
    ],
    appealOptions: [],
  };
}
