import { sample } from './__samples__';
import type {
  AttemptAnswerDto,
  PassportAchievementDetailDto,
  PassportEvidenceDto,
  PassportPortfolioDto,
  PassportProfileDto,
  PassportSkillsDto,
  QuestAccessRequestDto,
  QuestAttemptPaperDto,
  QuestDiagnosticSuggestionDto,
  QuestMentorMessageDto,
  QuestMentorTaskDetailDto,
  QuestMentorThreadDto,
  QuestHackathonDetailDto,
  QuestProgramDetailDto,
  QuestRunDto,
  QuestSubmissionDto,
  RewardPrivacyDto,
  WpErrorDto,
} from './questDtos';

/**
 * One route table for the IST API, served by the dev mock (axios-mock-adapter,
 * USE_MOCK_API=true) and by Jest (MSW). GETs answer with the real samples;
 * writes answer like the server does (runs and submits finish on the next
 * poll). Paths are relative to {API_URL} (…/wp-json/ist/v1).
 */

export type MockReply = [number, unknown];
type Handler = (
  match: RegExpExecArray,
  ctx: {
    query: URLSearchParams;
    body: Record<string, unknown>;
    /** the Bearer token sent, or "" */
    token: string;
  },
) => MockReply;

/** Demo account accepted by the mock API (dev builds + Jest). */
export const DEMO_USERNAME = 'aarav.mehta';
export const DEMO_EMAIL = 'aarav.mehta@ist.edu.in';
export const DEMO_PASSWORD = 'Student@123';
/** The emailed reset code the mock accepts (POST /auth/reset-password). */
export const DEMO_RESET_CODE = '123456';

/**
 * SSO link tokens the mock accepts (each works once, like the real link:
 * a second use answers 401 istc_sso_used).
 */
export const DEMO_SSO_TOKEN = 'demo-sso-token';
/** sign in a student whose access is not active (preview the blocked screens) */
export const INELIGIBLE_SSO_TOKEN = 'demo-ineligible';
export const SUSPENDED_SSO_TOKEN = 'demo-suspended';

const wpError = (status: number, code: string, message: string): MockReply => [
  status,
  { code, message, data: { status } } satisfies WpErrorDto,
];

let runs: Record<number, { code: string; problemId: number }> = {};
let submissions: Record<number, QuestSubmissionDto> = {};
let nextId = 1000;
let draftRevision = 1;
let usedSsoTokens = new Set<string>();
let attempts: Record<number, QuestAttemptPaperDto> = {};
let mentorThreads: Record<number, QuestMentorThreadDto> = {};
let mentorTasks: Record<number, QuestMentorTaskDetailDto> = {};
let privacy: RewardPrivacyDto | null = null;
let accessRequest: QuestAccessRequestDto | null = null;
/** program detail and hackathon detail after writes (apply, report, PR, register…) */
let programs: Record<string, QuestProgramDetailDto> = {};
let hackathon: QuestHackathonDetailDto | null = null;
let lpDone = new Set<number>();
/** changed by /auth/change-password and /auth/reset-password */
let password = DEMO_PASSWORD;
/** Passport after writes (profile, skills, public page, new or edited claims) */
let ppProfile: PassportProfileDto | null = null;
let ppSkills: PassportSkillsDto | null = null;
let ppPortfolio: PassportPortfolioDto | null = null;
let ppClaims: Record<string, PassportAchievementDetailDto> = {};
let ppWithdrawn = new Set<string>();

/** Jest: forget runs, submissions, drafts and used SSO tokens between tests. */
export function resetQuestMock() {
  runs = {};
  submissions = {};
  nextId = 1000;
  draftRevision = 1;
  usedSsoTokens = new Set();
  password = DEMO_PASSWORD;
  ppProfile = null;
  ppSkills = null;
  ppPortfolio = null;
  ppClaims = {};
  ppWithdrawn = new Set();
  attempts = {};
  mentorThreads = {};
  mentorTasks = {};
  privacy = null;
  accessRequest = null;
  programs = {};
  hackathon = null;
  lpDone = new Set();
}

/** GET /quest/programs/{id}: 2 GSoC mentee, 5 ICPC shortlisted, 4 GSoC open; 3 is 5's shape as the bootcamp */
function programDetail(pid: string): QuestProgramDetailDto | null {
  if (programs[pid]) return programs[pid];
  let p: QuestProgramDetailDto | null = null;
  if (pid === '2') p = sample('programGsoc');
  else if (pid === '5') p = sample('programIcpc');
  else if (pid === '4') p = sample('programOpen');
  else if (pid === '3') {
    const item = sample('programs').items.find(x => x.id === 3);
    const base = sample('programIcpc');
    if (item)
      p = {
        ...base,
        ...item,
        description: item.summary,
        questions: [
          'Which programming language will you use in contests, and for how long have you used it?',
          'Roughly how many problems have you solved so far on Quest or other judges?',
        ],
        stages: [
          {
            id: 3,
            ordinal: 1,
            title: 'Qualifier: Weekly Contest #2',
            stage_type: 'contest',
            status: 'open',
          },
          {
            id: 5,
            ordinal: 2,
            title: 'Coach interview',
            stage_type: 'interview',
            status: 'draft',
          },
        ],
        can_apply: false,
        application: item.application
          ? {
              id: 6,
              status: item.application.status,
              submitted_at: item.application.submitted_at,
              answers: {},
              team: null,
            }
          : null,
        mentor: null,
        milestones: [],
      };
  }
  if (p) programs[pid] = p;
  return p;
}

function hackathonDetail(): QuestHackathonDetailDto {
  if (!hackathon) hackathon = sample('hackathon');
  return hackathon;
}

const iso = (ms: number) => new Date(ms).toISOString();

/** Diagnostic papers are tagged with this instance id (the real one is 4). */
const DIAGNOSTIC_INSTANCE = sample('diagnostic').diagnostic?.instance_id ?? 4;

/** POST /quest/diagnostic: the sample paper with skill and level on each question. */
function startDiagnostic(): MockReply {
  const d = sample('diagnostic').diagnostic;
  if (!d) return wpError(404, 'qst_no_diagnostic', 'No diagnostic is open.');
  const open = Object.values(attempts).find(
    a => a.instance_id === d.instance_id && !a.submitted_at,
  );
  if (open) return [200, { ...open, resumed: true }];
  if (Object.values(attempts).some(a => a.instance_id === d.instance_id))
    return wpError(409, 'qst_no_attempts_left', 'You have no attempts left.');
  const now = Date.now();
  const base = sample('attempt');
  const skills = d.skills;
  let n = 0;
  const paper: QuestAttemptPaperDto = {
    ...base,
    attempt_id: nextId++,
    instance_id: d.instance_id,
    title: d.title,
    instructions: d.instructions,
    duration_minutes: d.duration_minutes,
    state: 'in_progress',
    started_at: iso(now),
    ends_at: iso(now + d.duration_minutes * 60_000),
    submitted_at: null,
    server_time: iso(now),
    answers: {},
    result: null,
    sections: base.sections.map(sec => ({
      ...sec,
      questions: sec.questions.map(q => {
        const skill = skills[n % skills.length];
        const level = skill.levels[Math.floor(n / skills.length) % 3] ?? 1;
        n += 1;
        return { ...q, skill_id: skill.id, level };
      }),
    })),
  };
  attempts[paper.attempt_id] = paper;
  return [201, paper];
}

/** Diagnostic submit: level passed at 60% of its marks; the suggestion is the highest level with every level below passed (min 1). Mock: an answered question counts as right. */
function diagnosticSuggestions(
  paper: QuestAttemptPaperDto,
): QuestDiagnosticSuggestionDto[] {
  const skills = sample('diagnostic').diagnostic?.skills ?? [];
  const answered = paper.answers ?? {};
  return skills.map(sk => {
    const levels = sk.levels.map(lv => {
      const qs = paper.sections
        .flatMap(sec => sec.questions)
        .filter(q => q.skill_id === sk.id && q.level === lv);
      const score = qs.filter(q => {
        const a = answered[String(q.id)];
        return a !== null && a !== undefined && a !== '';
      }).length;
      return {
        level: lv,
        score,
        max: qs.length,
        passed: qs.length > 0 && score / qs.length >= 0.6,
      };
    });
    let level = 1;
    for (const l of levels) {
      if (l.passed) level = l.level;
      else break;
    }
    const labels = ['Beginner', 'Practitioner', 'Competent'];
    return {
      skill_id: sk.id,
      skill: sk.name,
      suggested_level: level,
      level_label: labels[level - 1] ?? null,
      score: levels.reduce((n, l) => n + l.score, 0),
      confidence: 'high',
      partial: levels.some(l => l.max === 0),
      levels,
      taken_at: iso(Date.now()),
      attempt_id: paper.attempt_id,
    };
  });
}

/** POST /quest/assessments/{id}/attempts: the sample paper, started now. */
function startAttempt(assessmentId: string): MockReply {
  const item = sample('assessments').items.find(
    a => String(a.id) === assessmentId,
  );
  if (!item) return wpError(404, 'qst_not_found', 'Assessment not found.');
  if (item.window === 'upcoming')
    return wpError(403, 'qst_not_open', 'This assessment has not opened yet.');
  if (item.window === 'closed')
    return wpError(403, 'qst_closed', 'This assessment has closed.');
  const open = Object.values(attempts).find(
    a => a.instance_id === item.id && !a.submitted_at,
  );
  if (open) return [200, { ...open, resumed: true }];
  if (item.done || item.attempts_used >= Math.max(1, item.max_attempts))
    return wpError(409, 'qst_no_attempts_left', 'You have no attempts left.');
  const now = Date.now();
  const paper: QuestAttemptPaperDto = {
    ...sample('attempt'),
    attempt_id: nextId++,
    instance_id: item.id,
    title: item.title,
    duration_minutes: item.duration_minutes,
    state: 'in_progress',
    started_at: iso(now),
    ends_at: iso(now + item.duration_minutes * 60_000),
    submitted_at: null,
    server_time: iso(now),
    answers: {},
    result: null,
  };
  attempts[paper.attempt_id] = paper;
  return [201, paper];
}

/** A mentor question with all its messages (the sample, or built from the list). */
function mentorThread(qid: number): QuestMentorThreadDto | null {
  if (mentorThreads[qid]) return mentorThreads[qid];
  const full = sample('mentorQuestion');
  if (full.id === qid) return (mentorThreads[qid] = full);
  const item = sample('mentor').questions.find(q => q.id === qid);
  if (!item) return null;
  const messages = item.last ? [{ id: qid * 100, ...item.last }] : [];
  return (mentorThreads[qid] = {
    ...item,
    messages,
    message_count: messages.length,
  });
}

function mentorTask(tid: number): QuestMentorTaskDetailDto | null {
  if (mentorTasks[tid]) return mentorTasks[tid];
  const full = sample('mentorTask');
  if (full.id === tid) return (mentorTasks[tid] = full);
  const item = sample('mentor').tasks.find(t => t.id === tid);
  if (!item) return null;
  return (mentorTasks[tid] = {
    ...item,
    milestone_id: null,
    can_submit: ['assigned', 'in_progress', 'changes_requested'].includes(
      item.status,
    ),
    submissions: [],
    thread_id: null,
    thread_status: null,
    unread: false,
    messages: [],
  });
}

function mineMessage(body: string): QuestMentorMessageDto {
  return {
    id: nextId++,
    body,
    at: iso(Date.now()),
    mine: true,
    author: 'Test Student',
  };
}

/** Adds the student's message: the thread now waits for the mentor. */
function addToThread(t: QuestMentorThreadDto, body: string) {
  const msg = mineMessage(body);
  t.messages = [...t.messages, msg];
  t.message_count = t.messages.length;
  t.last = msg;
  t.status = 'open';
  t.awaiting = 'mentor';
  t.reply_due_at = iso(Date.now() + 48 * 3600_000);
  return msg;
}

const emptyBody = (body: unknown) => !String(body ?? '').trim();

/** One bad answer saves nothing (422 qst_bad_answer), like the server. */
function saveAttemptAnswers(
  paper: QuestAttemptPaperDto,
  answers: Record<string, AttemptAnswerDto>,
): MockReply | null {
  if (paper.submitted_at)
    return wpError(409, 'qst_attempt_closed', 'This attempt is closed.');
  const questions = paper.sections.flatMap(sec => sec.questions);
  for (const [qid, value] of Object.entries(answers)) {
    const q = questions.find(x => String(x.id) === qid);
    const keys = q?.options?.map(o => o.key) ?? [];
    if (!q || (value != null && value !== '' && !keys.includes(String(value))))
      return wpError(422, 'qst_bad_answer', `Answer ${qid} is not valid.`);
  }
  paper.answers = { ...paper.answers, ...answers };
  return null;
}

/** /quest/access for a token: the SSO preview tokens are blocked. */
function accessFor(token: string) {
  if (token === `sso-${INELIGIBLE_SSO_TOKEN}`) {
    return {
      allowed: false,
      reason: 'qst_no_access',
      message: null,
      staff: false,
    };
  }
  if (token === `sso-${SUSPENDED_SSO_TOKEN}`) {
    return {
      allowed: false,
      reason: 'qst_suspended',
      message: null,
      staff: false,
    };
  }
  return sample('access');
}

/** Mock judge: code containing "wrong" fails, an empty body / "pass" only is a wrong answer. */
function judgeVerdict(code: string): string {
  if (/wrong/i.test(code)) return 'wrong_answer';
  if (/syntax error/i.test(code)) return 'compile_error';
  const body = code.replace(/#.*$/gm, '').replace(/\s+/g, ' ').trim();
  if (!body || /^(def [^:]+:\s*)?pass\b/.test(body)) return 'wrong_answer';
  return 'accepted';
}

/** The server's new-password rules (istc_weak_password), or null when fine. */
function weakPassword(pw: string): string | null {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw))
    return 'Use at least one letter and one number.';
  if (pw !== pw.trim()) return 'Remove the space at the start or end.';
  if ([DEMO_USERNAME, DEMO_EMAIL].includes(pw.toLowerCase()))
    return "Don't use your username or email as your password.";
  return null;
}

// ── Passport helpers ────────────────────────────────────────────────────────

const ppProfileNow = () => ppProfile ?? sample('passportProfile');
const ppSkillsNow = () => ppSkills ?? sample('passportSkills');
const ppPortfolioNow = (): PassportPortfolioDto =>
  ppPortfolio ?? sample('portfolio');
const ppConflict = () =>
  wpError(
    409,
    'istc_version_conflict',
    'This was changed somewhere else. Pull down to refresh, then try again.',
  );

function linkEvidence(eid: number, url: string, at: string): PassportEvidenceDto {
  return {
    id: eid,
    kind: 'link',
    label: null,
    url,
    file_name: null,
    mime: null,
    size_bytes: null,
    scan_status: 'clean',
    created_at: at,
  };
}

const opt = (v: unknown) => {
  const t = String(v ?? '').trim();
  return t || null;
};

/** The editable claim fields of a POST / PATCH body. */
function claimFields(b: Record<string, unknown>) {
  return {
    title: String(b.title ?? '').trim(),
    issuer: opt(b.issuer),
    start_date: opt(b.start_date),
    end_date: opt(b.end_date),
    student_role: opt(b.student_role),
    description: opt(b.description),
    contribution: opt(b.contribution),
    outcome_type: opt(b.outcome_type),
  };
}

function claimProblem(b: Record<string, unknown>): MockReply | null {
  if (!String(b.title ?? '').trim())
    return wpError(422, 'istc_title_required', 'Add a title.');
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const start = opt(b.start_date);
  const end = opt(b.end_date);
  if ((start && !date.test(start)) || (end && !date.test(end)))
    return wpError(422, 'istc_invalid_date', 'Use dates like 2026-12-16.');
  if (start && end && end < start)
    return wpError(422, 'istc_invalid_date', 'The end date is before the start date.');
  const links = Array.isArray(b.links) ? (b.links as unknown[]) : [];
  if (links.some(u => !/^https:\/\/\S+$/.test(String(u))))
    return wpError(422, 'istc_invalid_url', 'Links must start with https://');
  return null;
}

/** GET /passport/me/achievements/{id}: my new or edited claims, then the samples. */
function claimDetail(aid: string): PassportAchievementDetailDto | null {
  if (ppWithdrawn.has(aid)) return null;
  if (ppClaims[aid]) return ppClaims[aid];
  const base = sample('passportAchievement');
  if (aid === String(base.id)) return base;
  const item = sample('achievements').items.find(a => String(a.id) === aid);
  if (!item) return null;
  const files =
    item.status === 'submitted'
      ? [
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
        ]
      : [];
  return {
    ...base,
    ...item,
    description: '',
    details: {},
    evidence: files,
    history: [],
    reviews: [],
    can_edit: item.status === 'submitted',
    can_submit: false,
    // verified facts can't be edited, only corrected
    can_request_correction: item.status === 'verified',
  };
}

const routes: [string, RegExp, Handler][] = [
  // ist-core
  [
    'POST',
    /^\/auth\/login$/,
    (_m, { body }) => {
      const login = String(body.login ?? '')
        .trim()
        .toLowerCase();
      if (
        (login !== DEMO_USERNAME && login !== DEMO_EMAIL) ||
        body.password !== password
      ) {
        return wpError(
          401,
          'istc_invalid_credentials',
          'Wrong username/email or password.',
        );
      }
      return [200, sample('login')];
    },
  ],
  [
    'POST',
    /^\/auth\/sso$/,
    (_m, { body }) => {
      const token = String(body.token ?? '');
      const known = [DEMO_SSO_TOKEN, INELIGIBLE_SSO_TOKEN, SUSPENDED_SSO_TOKEN];
      if (usedSsoTokens.has(token)) {
        return wpError(401, 'istc_sso_used', 'This link was already used.');
      }
      if (!known.includes(token)) {
        return wpError(401, 'istc_sso_invalid', 'This link is not valid.');
      }
      usedSsoTokens.add(token);
      return [200, { ...sample('login'), access_token: `sso-${token}` }];
    },
  ],
  [
    'POST',
    /^\/auth\/forgot-password$/,
    (_m, { body }) => {
      if (!String(body.login ?? '').trim())
        return wpError(400, 'istc_missing_fields', 'Enter your username or email.');
      return [
        200,
        {
          ok: true,
          message:
            'If an account matches, we have emailed a 6-digit code to it. It works for 15 minutes.',
          expires_in: 900,
          resend_after: 60,
        },
      ];
    },
  ],
  [
    'POST',
    /^\/auth\/reset-password$/,
    (_m, { body }) => {
      const login = String(body.login ?? '')
        .trim()
        .toLowerCase();
      if (
        (login !== DEMO_USERNAME && login !== DEMO_EMAIL) ||
        String(body.code ?? '').trim() !== DEMO_RESET_CODE
      )
        return wpError(
          400,
          'istc_reset_code_invalid',
          'This code is wrong or has expired. Ask for a new one.',
        );
      const weak = weakPassword(String(body.new_password ?? ''));
      if (weak) return wpError(422, 'istc_weak_password', weak);
      password = String(body.new_password);
      return [200, sample('login')];
    },
  ],
  [
    'POST',
    /^\/auth\/change-password$/,
    (_m, { body }) => {
      const next = String(body.new_password ?? '');
      if (body.current_password !== password)
        return wpError(
          400,
          'istc_wrong_password',
          'Your current password is wrong.',
        );
      if (next === password)
        return wpError(
          422,
          'istc_same_password',
          'Choose a password different from your current one.',
        );
      const weak = weakPassword(next);
      if (weak) return wpError(422, 'istc_weak_password', weak);
      password = next;
      return [200, { ...sample('login'), access_token: 'changed-token' }];
    },
  ],
  ['POST', /^\/auth\/refresh$/, () => [200, sample('login')]],
  ['POST', /^\/auth\/logout$/, () => [200, { ok: true }]],
  ['GET', /^\/me$/, () => [200, sample('me')]],
  ['GET', /^\/notifications$/, () => [200, sample('notifications')]],
  ['POST', /^\/notifications\/(\d+)\/read$/, () => [200, { ok: true }]],
  ['POST', /^\/notifications\/read-all$/, () => [200, { ok: true }]],
  ['GET', /^\/rewards\/me$/, () => [200, sample('rewards')]],
  ['GET', /^\/rewards\/me\/transactions$/, () => [200, sample('xpHistory')]],
  ['GET', /^\/rewards\/me\/badges$/, () => [200, sample('badges')]],
  [
    'GET',
    /^\/rewards\/me\/privacy$/,
    () => [200, privacy ?? sample('privacy')],
  ],
  [
    'PUT',
    /^\/rewards\/me\/privacy$/,
    (_m, { body }) => {
      const next = { ...(privacy ?? sample('privacy')) };
      next.leaderboard_opt_out = Boolean(body.leaderboard_opt_out);
      if (typeof body.alias === 'string') {
        const alias = body.alias.trim();
        if (alias && !/^[A-Za-z0-9 ._-]{3,40}$/.test(alias))
          return wpError(
            422,
            'istc_bad_alias',
            'Use 3–40 letters, digits, spaces, . _ -',
          );
        next.alias_status = alias ? 'pending' : 'none';
        next.pending_alias = alias || null;
        if (!alias) next.alias = null;
      }
      privacy = next;
      return [200, next];
    },
  ],
  ['GET', /^\/rewards\/leaderboards$/, () => [200, sample('leaderboards')]],
  [
    'GET',
    /^\/rewards\/leaderboards\/(\d+)$/,
    m =>
      m[1] === '1'
        ? [200, sample('leaderboard1')]
        : m[1] === '2'
        ? [200, sample('leaderboard2')]
        : wpError(404, 'istc_not_found', 'Leaderboard not found.'),
  ],
  ['GET', /^\/rewards\/grants$/, () => [200, sample('grants')]],
  [
    'GET',
    /^\/passport\/me$/,
    () => {
      const me = sample('passport');
      const mine = Object.values(ppClaims).filter(c => c.status !== 'verified');
      return [
        200,
        {
          ...me,
          pending: [...mine, ...me.pending],
          portfolio: {
            ...me.portfolio,
            public_enabled: ppPortfolioNow().public_enabled,
          },
        },
      ];
    },
  ],
  ['GET', /^\/passport\/me\/portfolio$/, () => [200, ppPortfolioNow()]],
  ['GET', /^\/passport\/me\/profile$/, () => [200, ppProfileNow()]],
  ['GET', /^\/passport\/me\/skills$/, () => [200, ppSkillsNow()]],
  [
    'GET',
    /^\/passport\/categories$/,
    () => [200, sample('passportCategories')],
  ],
  [
    'GET',
    /^\/passport\/me\/achievements\/(\d+)$/,
    m => {
      const a = claimDetail(m[1]);
      return a
        ? [200, a]
        : wpError(404, 'istc_not_found', 'Achievement not found.');
    },
  ],
  [
    'PATCH',
    /^\/passport\/me\/profile$/,
    (_m, { body }) => {
      const cur = ppProfileNow();
      if (body.expected_version !== cur.version) return ppConflict();
      const links = (body.links ?? {}) as Record<string, unknown>;
      const urls = ['github', 'linkedin', 'website'].map(k =>
        String(links[k] ?? '').trim(),
      );
      const portfolio = Array.isArray(links.portfolio)
        ? (links.portfolio as unknown[]).map(u => String(u).trim()).filter(Boolean)
        : [];
      if ([...urls, ...portfolio].some(u => u && !/^https:\/\/\S+$/.test(u)))
        return wpError(
          422,
          'istc_invalid_url',
          'Links must start with https://',
        );
      const headline = String(body.headline ?? '').trim();
      const bio = String(body.bio ?? '').trim();
      if (headline.length > 140)
        return wpError(422, 'istc_too_long', 'Keep the headline under 140 characters.');
      const interests = Array.isArray(body.interests)
        ? (body.interests as unknown[]).map(x => String(x).trim()).filter(Boolean)
        : [];
      ppProfile = {
        ...cur,
        headline: headline || null,
        bio: bio || null,
        interests,
        links: {
          github: urls[0],
          linkedin: urls[1],
          website: urls[2],
          portfolio,
        },
        version: cur.version + 1,
        updated_at: new Date().toISOString(),
        completeness: Math.min(
          100,
          40 +
            (headline ? 15 : 0) +
            (bio ? 15 : 0) +
            (interests.length ? 10 : 0) +
            (urls.some(Boolean) ? 20 : 0),
        ),
      };
      return [200, ppProfile];
    },
  ],
  [
    'PUT',
    /^\/passport\/me\/skills$/,
    (_m, { body }) => {
      const list = Array.isArray(body.skills)
        ? (body.skills as { name?: unknown; level_label?: unknown }[])
        : [];
      const cur = ppSkillsNow();
      ppSkills = {
        ...cur,
        self_reported: list
          .map(x => ({
            name: String(x.name ?? '').trim(),
            label: String(x.level_label ?? '').trim(),
          }))
          .filter(x => x.name)
          .map(x => ({
            skill_key: x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: x.name,
            group: null,
            framework_version: '',
            level: 0,
            level_label: x.label || null,
            self_reported: true,
            evidence_achievement_id: null,
            assessed_at: null,
          })),
      };
      return [200, ppSkills];
    },
  ],
  [
    'PUT',
    /^\/passport\/me\/portfolio$/,
    (_m, { body }) => {
      const cur = ppPortfolioNow();
      if (
        body.expected_version !== undefined &&
        body.expected_version !== cur.version
      )
        return ppConflict();
      const on = !!body.public_enabled;
      const slug = String(body.slug ?? '').trim() || cur.slug || 'test-student';
      ppPortfolio = {
        ...cur,
        public_enabled: on,
        slug,
        sections: Array.isArray(body.sections)
          ? (body.sections as string[])
          : cur.sections,
        public_url: on
          ? `https://tlms.intellipaat.com/ist/p/${slug}`
          : cur.public_url,
        published_at: on ? new Date().toISOString() : cur.published_at,
        version: (cur.version ?? 1) + 1,
      };
      return [200, ppPortfolio];
    },
  ],
  [
    'POST',
    /^\/passport\/me\/achievements$/,
    (_m, { body }) => {
      const cat = sample('passportCategories').items.find(
        c => c.code === body.category,
      );
      if (!cat || !cat.manual_allowed)
        return wpError(422, 'istc_invalid_category', 'Choose a category.');
      const bad = claimProblem(body);
      if (bad) return bad;
      const now = new Date().toISOString();
      const newId = nextId++;
      const links = Array.isArray(body.links) ? (body.links as string[]) : [];
      const claim: PassportAchievementDetailDto = {
        ...sample('passportAchievement'),
        id: newId,
        category: { id: cat.id, code: cat.code, name: cat.name, group: cat.group },
        achievement_type: 'self_reported',
        source_system: 'student',
        source_label: 'You',
        self_reported: true,
        status: 'draft',
        submitted_at: null,
        verified_at: null,
        created_at: now,
        updated_at: now,
        revision: 1,
        version: 1,
        details: {},
        evidence: links.map((u, i) => linkEvidence(newId * 10 + i, u, now)),
        history: [{ revision: 1, change_source: 'student', created_at: now, snapshot: {} }],
        reviews: [],
        corrections: [],
        can_edit: true,
        can_submit: true,
        can_request_correction: false,
        can_nominate: false,
        ...claimFields(body),
      };
      ppClaims[String(newId)] = claim;
      return [201, claim];
    },
  ],
  [
    'PATCH',
    /^\/passport\/me\/achievements\/(\d+)$/,
    (m, { body }) => {
      const a = claimDetail(m[1]);
      if (!a) return wpError(404, 'istc_not_found', 'Achievement not found.');
      if (!a.can_edit)
        return wpError(409, 'istc_not_editable', 'This achievement can no longer be changed.');
      if (body.expected_version !== a.version) return ppConflict();
      const bad = claimProblem(body);
      if (bad) return bad;
      const next = {
        ...a,
        ...claimFields(body),
        version: a.version + 1,
        revision: a.revision + 1,
        updated_at: new Date().toISOString(),
      };
      ppClaims[m[1]] = next;
      return [200, next];
    },
  ],
  [
    'DELETE',
    /^\/passport\/me\/achievements\/(\d+)$/,
    m => {
      const a = claimDetail(m[1]);
      if (!a) return wpError(404, 'istc_not_found', 'Achievement not found.');
      if (a.status !== 'draft')
        return wpError(409, 'istc_not_draft', 'Only drafts can be withdrawn.');
      delete ppClaims[m[1]];
      ppWithdrawn.add(m[1]);
      return [200, { ok: true }];
    },
  ],
  [
    'POST',
    /^\/passport\/me\/achievements\/(\d+)\/evidence$/,
    (m, { body }) => {
      const a = claimDetail(m[1]);
      if (!a) return wpError(404, 'istc_not_found', 'Achievement not found.');
      if (!a.can_edit)
        return wpError(409, 'istc_not_editable', 'This achievement can no longer be changed.');
      const now = new Date().toISOString();
      let ev: PassportEvidenceDto;
      if (body.kind === 'url') {
        const url = String(body.url ?? '').trim();
        if (!/^https:\/\/\S+$/.test(url))
          return wpError(422, 'istc_invalid_url', 'Links must start with https://');
        ev = linkEvidence(nextId++, url, now);
      } else if (body.kind === 'file') {
        ev = {
          id: nextId++,
          kind: 'file',
          label: null,
          url: null,
          file_name: String(body.file_name ?? 'file'),
          mime: 'application/pdf',
          size_bytes: Math.round((String(body.data_base64 ?? '').length * 3) / 4),
          scan_status: 'pending',
          created_at: now,
        };
      } else return wpError(422, 'istc_invalid_evidence', 'Add a link or a file.');
      const next = { ...a, evidence: [...a.evidence, ev] };
      ppClaims[m[1]] = next;
      return [201, next];
    },
  ],
  [
    'DELETE',
    /^\/passport\/me\/achievements\/(\d+)\/evidence\/(\d+)$/,
    m => {
      const a = claimDetail(m[1]);
      if (!a) return wpError(404, 'istc_not_found', 'Achievement not found.');
      if (!a.can_edit)
        return wpError(409, 'istc_not_editable', 'This achievement can no longer be changed.');
      const next = {
        ...a,
        evidence: a.evidence.filter(e => String(e.id) !== m[2]),
      };
      ppClaims[m[1]] = next;
      return [200, next];
    },
  ],
  [
    'POST',
    /^\/passport\/me\/achievements\/(\d+)\/submit$/,
    (m, { body }) => {
      const a = claimDetail(m[1]);
      if (!a) return wpError(404, 'istc_not_found', 'Achievement not found.');
      if (!a.can_submit)
        return wpError(409, 'istc_not_submittable', 'This achievement was already sent.');
      if (body.declaration !== true)
        return wpError(422, 'istc_declaration_required', 'Confirm the declaration first.');
      if (body.expected_version !== a.version) return ppConflict();
      const now = new Date().toISOString();
      const next = {
        ...a,
        status: 'submitted',
        submitted_at: now,
        version: a.version + 1,
        can_edit: false,
        can_submit: false,
      };
      ppClaims[m[1]] = next;
      return [200, next];
    },
  ],
  [
    'POST',
    /^\/passport\/me\/achievements\/(\d+)\/correction$/,
    (m, { body }) => {
      const a = claimDetail(m[1]);
      if (!a) return wpError(404, 'istc_not_found', 'Achievement not found.');
      if (!a.can_request_correction)
        return wpError(409, 'istc_no_correction', 'You can’t ask for a correction on this one.');
      const reason = String(body.reason ?? '').trim();
      if (reason.length < 10)
        return wpError(422, 'istc_reason_short', 'Say what is wrong in at least 10 characters.');
      ppClaims[m[1]] = {
        ...a,
        corrections: [
          ...a.corrections,
          { id: nextId++, status: 'open', reason, created_at: new Date().toISOString() },
        ],
      };
      return [201, { ok: true }];
    },
  ],
  [
    'GET',
    /^\/passport\/evidence\/(\d+)$/,
    () => [
      200,
      {
        // a one-page blank PDF
        data_base64:
          'JVBERi0xLjQKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqIDIgMCBvYmo8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PmVuZG9iaiAzIDAgb2JqPDwvVHlwZS9QYWdlL01lZGlhQm94WzAgMCA2MTIgNzkyXS9QYXJlbnQgMiAwIFI+PmVuZG9iagp0cmFpbGVyPDwvUm9vdCAxIDAgUj4+CiUlRU9G',
        mime: 'application/pdf',
        file_name: 'certificate.pdf',
      },
    ],
  ],
  ['GET', /^\/me\/github$/, () => [200, sample('github')]],
  [
    'POST',
    /^\/me\/github\/connect$/,
    () => [
      200,
      { url: 'https://github.com/login/oauth/authorize?client_id=demo' },
    ],
  ],

  // Learning paths (ist-legacy /lp/*)
  ['GET', /^\/lp\/dashboard$/, () => [200, sample('lpDashboard')]],
  ['GET', /^\/lp\/paths$/, () => [200, sample('lpPaths')]],
  ['GET', /^\/lp\/journey$/, () => [200, sample('lpJourney')]],
  [
    'GET',
    /^\/lp\/journey\/(\d+)$/,
    m => {
      if (m[1] !== '1') {
        const s = sample('lpJourney').mainFlow.find(x => String(x.id) === m[1]);
        if (!s) return wpError(404, 'lp_not_found', 'Subject not found.');
        return [
          403,
          {
            code: 'lp_locked',
            message: s.lockState.message ?? 'This subject is locked.',
            data: { status: 403 },
          },
        ];
      }
      const subj = sample('lpSubject');
      subj.difficultyLevels.forEach(l =>
        l.exercises.forEach(e => {
          if (lpDone.has(e.id)) {
            e.status = 'completed';
            e.submissionState = 'passed';
            e.submitted = true;
            e.earnedXp = e.baseXp;
          }
        }),
      );
      return [200, subj];
    },
  ],
  [
    'GET',
    /^\/lp\/exercise\/(\d+)$/,
    m => {
      const ex =
        m[1] === '1'
          ? sample('lpExerciseVideo')
          : m[1] === '3'
          ? sample('lpExerciseQuiz')
          : m[1] === '4'
          ? sample('lpExercise')
          : null;
      if (!ex) {
        const all = sample('lpSubject').difficultyLevels.flatMap(
          l => l.exercises,
        );
        const e = all.find(x => String(x.id) === m[1]);
        if (!e) return wpError(404, 'lp_not_found', 'Exercise not found.');
        if (e.lockState.status === 'locked')
          return [
            403,
            {
              code: 'lp_locked',
              message: 'Complete the earlier exercises first.',
              data: { status: 403 },
            },
          ];
        const base = sample('lpExercise');
        return [
          200,
          {
            ...base,
            id: e.id,
            title: e.title,
            type: e.kind,
            kind: e.kind,
            baseXp: e.baseXp,
            pdfUrl: null,
            contentHtml: `<p>${e.title}</p>`,
          },
        ];
      }
      if (lpDone.has(ex.id)) {
        ex.completed = true;
        ex.status = 'completed';
        ex.submissionState = 'passed';
        ex.earnedXp = ex.baseXp;
      }
      return [200, ex];
    },
  ],
  [
    'POST',
    /^\/lp\/exercise\/(\d+)\/complete$/,
    m => {
      lpDone.add(Number(m[1]));
      const ex = m[1] === '4' ? sample('lpExercise') : null;
      return [200, { success: true, xpEarned: ex?.baseXp ?? 20 }];
    },
  ],
  [
    'GET',
    /^\/lp\/mcq\/(\d+)$/,
    m =>
      m[1] === '3'
        ? [200, sample('lpQuiz')]
        : m[1] === '6'
        ? [
            200,
            {
              ...sample('lpQuiz'),
              quiz: {
                id: 2,
                title: 'Quiz: Conditions and Loops',
                description: 'Three questions on if, for and while.',
              },
              showAnswers: false,
              submission: null,
              questions: sample('lpQuiz')
                .questions.slice(0, 3)
                .map(q => ({
                  id: q.id,
                  question: q.question,
                  options: q.options,
                  multiple: q.multiple,
                })),
            },
          ]
        : wpError(404, 'lp_not_found', 'Quiz not found.'),
  ],
  [
    'POST',
    /^\/lp\/mcq\/(\d+)$/,
    (m, { body }) => {
      const quiz = sample('lpQuiz');
      const answers = (body.answers ?? {}) as Record<string, number[]>;
      const questions = quiz.questions.slice(0, m[1] === '6' ? 3 : 5).map(q => {
        const selected = (answers[String(q.id)] ?? []).slice().sort();
        const correct = q.correct ?? [];
        return {
          ...q,
          selected,
          isCorrect: JSON.stringify(selected) === JSON.stringify(correct),
        };
      });
      const right = questions.filter(q => q.isCorrect).length;
      lpDone.add(Number(m[1]));
      return [
        200,
        {
          ...quiz,
          showAnswers: true,
          questions,
          submission: {
            correct: right,
            total: questions.length,
            percent: Math.round((right / questions.length) * 100),
            xp: Math.round((60 * right) / questions.length),
            submittedAt: '2026-12-15 20:00:00',
          },
        },
      ];
    },
  ],
  ['GET', /^\/lp\/xp-ledger$/, () => [200, sample('lpLedger')]],
  ['GET', /^\/lp\/leaderboard\/overall$/, () => [200, sample('lpOverall')]],
  ['GET', /^\/lp\/leaderboard\/weekly$/, () => [200, sample('lpWeekly')]],
  [
    'GET',
    /^\/passport\/me\/achievements$/,
    (_m, { query }) => {
      const all = sample('achievements');
      const status = query.get('status');
      const perPage = Number(query.get('per_page') ?? 20);
      const items = [
        ...Object.values(ppClaims).filter(
          c => !all.items.some(a => a.id === c.id),
        ),
        ...all.items.map(a => ppClaims[String(a.id)] ?? a),
      ].filter(a => !status || a.status === status);
      return [
        200,
        {
          items: items.slice(0, perPage),
          total: items.length,
          page: 1,
          per_page: perPage,
        },
      ];
    },
  ],

  // Quest: home and profile
  ['GET', /^\/quest\/appeals$/, () => [200, sample('appeals')]],
  ['GET', /^\/quest\/access$/, (_m, { token }) => [200, accessFor(token)]],
  [
    'GET',
    /^\/quest\/access\/request$/,
    (_m, { token }) => {
      const access = accessFor(token);
      return [
        200,
        {
          request: accessRequest,
          access: {
            allowed: access.allowed,
            reason: access.reason,
            message: access.message,
          },
          can_request: !access.allowed && accessRequest?.status !== 'pending',
          can_request_again_at: null,
          server_time: iso(Date.now()),
        },
      ];
    },
  ],
  [
    'POST',
    /^\/quest\/access\/request$/,
    (_m, { body }) => {
      const note = typeof body.note === 'string' ? body.note.trim() : '';
      if (note.length > 1000)
        return wpError(
          422,
          'qst_note_too_long',
          'Keep the note under 1,000 characters.',
        );
      if (accessRequest?.status === 'pending')
        return [200, { request: accessRequest, replayed: true }];
      accessRequest = {
        id: nextId++,
        status: 'pending',
        note: note || null,
        decision_note: null,
        created_at: iso(Date.now()),
        decided_at: null,
      };
      return [201, { request: accessRequest, replayed: false }];
    },
  ],
  ['GET', /^\/quest\/me$/, () => [200, sample('questMe')]],
  ['PUT', /^\/quest\/me\/profile$/, () => [200, { ok: true }]],
  ['GET', /^\/quest\/home$/, () => [200, sample('home')]],
  ['GET', /^\/quest\/streak$/, () => [200, sample('streak')]],

  // Practice
  ['GET', /^\/quest\/runtimes$/, () => [200, sample('runtimes')]],
  ['GET', /^\/quest\/problems$/, () => [200, sample('problems')]],
  [
    'POST',
    /^\/quest\/problems\/(\d+)\/bookmark$/,
    () => [200, { bookmarked: true }],
  ],
  [
    'DELETE',
    /^\/quest\/problems\/(\d+)\/bookmark$/,
    () => [200, { bookmarked: false }],
  ],
  [
    'GET',
    /^\/quest\/problems\/([\w-]+)$/,
    m => {
      const p = sample('problem');
      const list = sample('problems').items;
      const hit = list.find(i => String(i.id) === m[1] || i.slug === m[1]);
      if (!hit) return wpError(404, 'qst_not_found', 'Problem not found.');
      return [
        200,
        {
          ...p,
          id: hit.id,
          slug: hit.slug,
          title: hit.title,
          difficulty: hit.difficulty,
          tags: hit.tags,
          bookmarked: hit.bookmarked,
          status: {
            solved: hit.status === 'solved',
            attempted: hit.status !== 'unsolved',
            last_verdict: hit.status === 'solved' ? 'accepted' : null,
          },
        },
      ];
    },
  ],
  [
    'GET',
    /^\/quest\/drafts$/,
    () => [200, { ...sample('draft'), revision: draftRevision }],
  ],
  [
    'PUT',
    /^\/quest\/drafts$/,
    (_m, { body }) => {
      if (Number(body.revision) !== draftRevision) {
        return wpError(
          409,
          'qst_conflict',
          'This draft changed on another device.',
        );
      }
      draftRevision += 1;
      return [
        200,
        { revision: draftRevision, saved_at: new Date().toISOString() },
      ];
    },
  ],
  [
    'POST',
    /^\/quest\/runs$/,
    (_m, { body }) => {
      const id = nextId++;
      runs[id] = {
        code: String(body.code ?? ''),
        problemId: Number(body.problem_id),
      };
      return [201, { id, status: 'queued' }];
    },
  ],
  [
    'GET',
    /^\/quest\/runs\/(\d+)$/,
    m => {
      const run = runs[Number(m[1])];
      if (!run) return wpError(404, 'qst_not_found', 'Run not found.');
      const verdict = judgeVerdict(run.code);
      const samplesOf = sample('problem').samples;
      const dto: QuestRunDto = {
        id: Number(m[1]),
        status: 'done',
        verdict,
        input_kind: 'samples',
        compile_output:
          verdict === 'compile_error' ? 'SyntaxError: invalid syntax' : null,
        cases: samplesOf.map(s => ({
          ordinal: s.ordinal,
          verdict: verdict === 'accepted' ? 'accepted' : 'wrong_answer',
          input: s.input,
          expected: s.output,
          output: verdict === 'accepted' ? s.output : '',
          time_ms: 30,
        })),
        created_at: new Date().toISOString(),
        finished_at: new Date().toISOString(),
      };
      return [200, dto];
    },
  ],
  [
    'POST',
    /^\/quest\/submissions$/,
    (_m, { body }) => {
      const id = nextId++;
      const base = sample('submission');
      const verdict = judgeVerdict(String(body.code ?? ''));
      submissions[id] = {
        ...base,
        id,
        problem_id: Number(body.problem_id),
        runtime: String(body.runtime ?? 'python'),
        context_type:
          (body.context_type as QuestSubmissionDto['context_type']) ??
          'practice',
        context_id: (body.context_id as number | undefined) ?? null,
        status: 'judged',
        verdict,
        score: verdict === 'accepted' ? 100 : 0,
        tests_passed: verdict === 'accepted' ? 4 : 1,
        tests_total: 4,
        code: String(body.code ?? ''),
        submitted_at: new Date().toISOString(),
        judged_at: new Date().toISOString(),
      };
      return [201, { ...submissions[id], status: 'queued', verdict: null }];
    },
  ],
  ['GET', /^\/quest\/submissions$/, () => [200, sample('submissions')]],
  [
    'GET',
    /^\/quest\/submissions\/(\d+)$/,
    m => [200, submissions[Number(m[1])] ?? sample('submission')],
  ],
  [
    'GET',
    /^\/quest\/practice-summary$/,
    () => [200, sample('practiceSummary')],
  ],
  ['GET', /^\/quest\/assignments$/, () => [200, sample('assignments')]],
  ['GET', /^\/quest\/assignments\/(\d+)$/, () => [200, sample('assignment')]],

  // Contests, teams, ICPC
  [
    'GET',
    /^\/quest\/contests$/,
    (_m, { query }) => [
      200,
      query.get('when') === 'past'
        ? sample('contestsPast')
        : sample('contests'),
    ],
  ],
  [
    'GET',
    /^\/quest\/contests\/(\d+)$/,
    m => {
      const all = [
        ...sample('contests').items,
        ...sample('contestsPast').items,
        ...sample('home').contests,
      ];
      const detail = sample('contest');
      if (String(detail.id) === m[1]) return [200, detail];
      const hit = all.find(c => String(c.id) === m[1]);
      return hit
        ? [200, { problems: [], ...hit }]
        : wpError(404, 'qst_not_found', 'Contest not found.');
    },
  ],
  [
    'POST',
    /^\/quest\/contests\/(\d+)\/register$/,
    () => [
      200,
      {
        status: 'registered',
        participant_key: 'u:16',
        team_id: null,
        ends_at: null,
        registered_at: new Date().toISOString(),
      },
    ],
  ],
  ['POST', /^\/quest\/contests\/(\d+)\/withdraw$/, () => [200, { ok: true }]],
  [
    'GET',
    /^\/quest\/contests\/(\d+)\/scoreboard$/,
    m =>
      m[1] === '3'
        ? wpError(
            409,
            'qst_not_started',
            'The scoreboard opens when the contest starts.',
          )
        : [200, sample('scoreboard')],
  ],
  [
    'GET',
    /^\/quest\/contests\/(\d+)\/analysis$/,
    () => [200, sample('analysis')],
  ],
  ['GET', /^\/quest\/teams$/, () => [200, sample('teams')]],
  ['GET', /^\/quest\/icpc$/, () => [200, sample('icpc')]],
  [
    'POST',
    /^\/quest\/icpc\/cohorts\/(\d+)\/apply$/,
    () => [200, { id: nextId++, status: 'submitted', replayed: false }],
  ],

  // Mini Quests
  ['GET', /^\/quest\/mini-quests$/, () => [200, sample('miniQuests')]],
  [
    'GET',
    /^\/quest\/mini-quests\/(\d+)$/,
    m =>
      String(sample('miniQuest').id) === m[1]
        ? [200, sample('miniQuest')]
        : wpError(404, 'qst_not_found', 'Mini Quest not found.'),
  ],

  // Read-only
  ['GET', /^\/quest\/mastery$/, () => [200, sample('mastery')]],
  ['GET', /^\/quest\/assessments$/, () => [200, sample('assessments')]],
  ['POST', /^\/quest\/assessments\/(\d+)\/attempts$/, m => startAttempt(m[1])],
  [
    'GET',
    /^\/quest\/diagnostic$/,
    () => {
      const st = sample('diagnostic');
      if (!st.diagnostic) return [200, st];
      const mine = Object.values(attempts).find(
        a => a.instance_id === st.diagnostic!.instance_id,
      );
      if (!mine) return [200, st];
      const submitted = !!mine.submitted_at;
      return [
        200,
        {
          ...st,
          diagnostic: {
            ...st.diagnostic,
            attempts_used: 1,
            can_start: !submitted,
            blocked_reason: submitted ? 'no_attempts_left' : null,
            attempt: {
              id: mine.attempt_id,
              state: mine.state,
              started_at: mine.started_at,
              submitted_at: mine.submitted_at,
            },
          },
          results: submitted ? diagnosticSuggestions(mine) : st.results,
        },
      ];
    },
  ],
  ['POST', /^\/quest\/diagnostic$/, () => startDiagnostic()],
  ['GET', /^\/quest\/plan\/today$/, () => [200, sample('planToday')]],
  [
    'GET',
    /^\/quest\/assessments\/attempts\/(\d+)$/,
    m => {
      const paper = attempts[Number(m[1])];
      if (paper) return [200, { ...paper, server_time: iso(Date.now()) }];
      return String(sample('attempt').attempt_id) === m[1]
        ? [200, sample('attempt')]
        : wpError(404, 'qst_not_found', 'Attempt not found.');
    },
  ],
  [
    'PUT',
    /^\/quest\/assessments\/attempts\/(\d+)\/answers$/,
    (m, { body }) => {
      const paper = attempts[Number(m[1])];
      if (!paper) return wpError(404, 'qst_not_found', 'Attempt not found.');
      const answers = (body.answers ?? {}) as Record<string, AttemptAnswerDto>;
      const failed = saveAttemptAnswers(paper, answers);
      if (failed) return failed;
      return [
        200,
        {
          attempt_id: paper.attempt_id,
          saved: Object.keys(answers).length,
          revisions: 1,
          saved_at: iso(Date.now()),
          ends_at: paper.ends_at,
          server_time: iso(Date.now()),
        },
      ];
    },
  ],
  [
    'POST',
    /^\/quest\/assessments\/attempts\/(\d+)\/submit$/,
    (m, { body }) => {
      const paper = attempts[Number(m[1])];
      if (!paper) return wpError(404, 'qst_not_found', 'Attempt not found.');
      if (!paper.submitted_at) {
        const answers = body.answers as
          | Record<string, AttemptAnswerDto>
          | undefined;
        const failed = answers ? saveAttemptAnswers(paper, answers) : null;
        if (failed) return failed;
        paper.submitted_at = iso(Date.now());
        paper.state = 'submitted';
      }
      const isDiagnostic = paper.instance_id === DIAGNOSTIC_INSTANCE;
      return [
        200,
        {
          attempt_id: paper.attempt_id,
          state: paper.state,
          submitted_at: paper.submitted_at,
          released: false,
          result: null,
          ...(isDiagnostic
            ? {
                diagnostic: {
                  released: true,
                  partial: false,
                  suggestions: diagnosticSuggestions(paper),
                },
              }
            : {}),
          server_time: iso(Date.now()),
        },
      ];
    },
  ],
  ['GET', /^\/quest\/programs$/, () => [200, sample('programs')]],
  [
    'GET',
    /^\/quest\/programs\/(\d+)$/,
    m => {
      const p = programDetail(m[1]);
      return p ? [200, p] : wpError(404, 'qst_not_found', 'Program not found.');
    },
  ],
  [
    'POST',
    /^\/quest\/programs\/(\d+)\/apply$/,
    (m, { body }) => {
      const p = programDetail(m[1]);
      if (!p) return wpError(404, 'qst_not_found', 'Program not found.');
      if (!p.can_apply)
        return p.application
          ? [200, { application: p.application, replayed: true }]
          : wpError(409, 'qst_closed', 'Applications are closed.');
      const answers = (body.answers ?? {}) as Record<string, string>;
      if (p.questions.some((_q, i) => !String(answers[String(i)] ?? '').trim()))
        return wpError(422, 'qst_missing_answers', 'Answer every question.');
      p.application = {
        id: nextId++,
        status: 'submitted',
        submitted_at: iso(Date.now()),
        answers,
        team: null,
      };
      p.can_apply = false;
      return [201, { application: p.application, replayed: false }];
    },
  ],
  [
    'POST',
    /^\/quest\/programs\/(\d+)\/reports$/,
    (m, { body }) => {
      const p = programDetail(m[1]);
      if (!p) return wpError(404, 'qst_not_found', 'Program not found.');
      if (!p.can_report)
        return wpError(
          403,
          'qst_not_mentee',
          'Only mentees send weekly reports.',
        );
      const done = String(body.done ?? '').trim();
      const next = String(body.next ?? '').trim();
      if (!done || !next)
        return wpError(
          422,
          'qst_empty_text',
          'Say what you did and what is next.',
        );
      const week = String(body.week ?? p.report_weeks[0]?.week ?? '');
      const w = p.report_weeks.find(x => x.week === week);
      if (!w)
        return wpError(422, 'qst_bad_week', 'Pick one of the listed weeks.');
      const old = p.weekly_reports.find(r => r.week === week);
      if (old && !old.can_edit)
        return wpError(
          409,
          'qst_report_locked',
          'Your mentor has reviewed this report.',
        );
      const report = {
        id: old?.id ?? nextId++,
        week,
        week_starts_on: w.week_starts_on,
        week_ends_on: w.week_ends_on,
        due_at: w.due_at,
        done,
        next,
        blockers: body.blockers ? String(body.blockers) : null,
        hours: body.hours == null ? null : Number(body.hours),
        status: 'submitted',
        submitted_at: old?.submitted_at ?? iso(Date.now()),
        updated_at: iso(Date.now()),
        revision: (old?.revision ?? 0) + 1,
        can_edit: true,
      };
      p.weekly_reports = [
        report,
        ...p.weekly_reports.filter(r => r.week !== week),
      ];
      w.report_id = report.id;
      w.status = 'submitted';
      return [old ? 200 : 201, { report }];
    },
  ],
  [
    'POST',
    /^\/quest\/programs\/(\d+)\/pull-requests$/,
    (m, { body }) => {
      const p = programDetail(m[1]);
      if (!p) return wpError(404, 'qst_not_found', 'Program not found.');
      if (p.program !== 'gsoc')
        return wpError(
          422,
          'qst_not_gsoc',
          'Pull requests are for GSoC programs.',
        );
      const url = String(body.url ?? '').trim();
      const mm = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)\/?$/.exec(
        url,
      );
      if (!mm)
        return wpError(
          422,
          'qst_bad_pr_url',
          'Paste a link like https://github.com/owner/repo/pull/12.',
        );
      if (url.includes('/taken/'))
        return wpError(
          409,
          'qst_pr_taken',
          'Another student has already added this pull request.',
        );
      const old = p.pull_requests.find(x => x.url === url);
      if (old) return [200, { pull_request: old, existing: true }];
      const pr = {
        id: nextId++,
        repo: mm[1],
        number: Number(mm[2]),
        title: String(body.title ?? '') || `${mm[1]}#${mm[2]}`,
        url,
        state: 'open',
        is_draft: false,
        additions: null,
        deletions: null,
        opened_at: null,
        merged_at: null,
        closed_at: null,
        source: 'manual',
        verification: 'pending',
        tracked_repo: false,
        created_at: iso(Date.now()),
      };
      p.pull_requests = [pr, ...p.pull_requests];
      return [201, { pull_request: pr, existing: false }];
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/reviews\/(\d+)\/response$/,
    (m, { body }) => {
      const p = programDetail('2');
      const r = p?.reviews.find(x => String(x.id) === m[1]);
      if (!r) return wpError(404, 'qst_not_found', 'Review not found.');
      if (r.status === 'resolved')
        return wpError(409, 'qst_review_resolved', 'This review is closed.');
      const response = String(body.response ?? '');
      const text = String(body.text ?? '').trim();
      if (response !== 'acknowledged' && !text)
        return wpError(422, 'qst_empty_text', 'Write your answer first.');
      r.mentee_response = response;
      r.mentee_response_text = text || null;
      r.mentee_responded_at = iso(Date.now());
      return [200, { review: r }];
    },
  ],
  [
    'GET',
    /^\/quest\/icpc\/cohorts\/(\d+)\/interview$/,
    () => [200, sample('interview')],
  ],
  [
    'POST',
    /^\/quest\/icpc\/cohorts\/(\d+)\/interview$/,
    () => wpError(409, 'qst_slot_full', 'That slot has just filled up.'),
  ],
  [
    'DELETE',
    /^\/quest\/icpc\/cohorts\/(\d+)\/interview$/,
    () => wpError(404, 'qst_not_found', 'You have no interview booked.'),
  ],
  ['GET', /^\/quest\/hackathons$/, () => [200, sample('hackathons')]],
  [
    'GET',
    /^\/quest\/hackathons\/([\w-]+)$/,
    m => {
      const h = hackathonDetail();
      return m[1] === String(h.id) || m[1] === h.slug
        ? [200, h]
        : wpError(404, 'qst_not_found', 'Hackathon not found.');
    },
  ],
  [
    'POST',
    /^\/quest\/hackathons\/([\w-]+)\/register$/,
    (_m, { body }) => {
      const h = hackathonDetail();
      if (!body.team_id && h.team_min > 1)
        return wpError(
          422,
          'qst_team_required',
          h.register_blockers[0]?.message ?? 'Form a team first.',
        );
      const registration = {
        id: nextId++,
        status: 'registered',
        team_id: Number(body.team_id) || null,
        statement_id: body.statement_id ? Number(body.statement_id) : null,
        registered_at: iso(Date.now()),
      };
      h.registration = registration;
      h.can_register = false;
      h.can_withdraw = true;
      h.register_blockers = [];
      return [201, { registration, replayed: false }];
    },
  ],
  [
    'POST',
    /^\/quest\/hackathons\/([\w-]+)\/withdraw$/,
    () => {
      const h = hackathonDetail();
      if (!h.registration)
        return wpError(409, 'qst_not_registered', 'You are not registered.');
      const registration = { ...h.registration, status: 'withdrawn' };
      h.registration = null;
      h.can_withdraw = false;
      return [200, { ok: true, registration }];
    },
  ],
  [
    'POST',
    /^\/quest\/teams$/,
    (_m, { body }) => {
      const name = String(body.name ?? '').trim();
      if (!name) return wpError(422, 'qst_bad_name', 'Give your team a name.');
      const ctx = String(body.context_type ?? 'general');
      const h = ctx === 'hackathon' ? hackathonDetail() : null;
      const team = {
        id: nextId++,
        name,
        context_type: ctx,
        context_id: body.context_id ? Number(body.context_id) : null,
        captain_id: 16,
        college_id: 1,
        min_size: h?.team_min ?? 2,
        max_size: h?.team_max ?? 3,
        status: 'forming',
        revision: 1,
        members: [
          {
            user_id: 16,
            name: 'Test Student',
            role: 'captain',
            joined_at: iso(Date.now()),
          },
        ],
        pending_invites: [],
        is_captain: true,
      };
      if (h) h.my_team = team as QuestHackathonDetailDto['my_team'];
      if (h)
        h.register_blockers = [
          { code: 'team_not_locked', message: 'Lock your team to register.' },
        ];
      return [201, team];
    },
  ],
  [
    'POST',
    /^\/quest\/teams\/(\d+)\/invite$/,
    (m, { body }) => {
      const t = hackathonDetail().my_team;
      if (!t || String(t.id) !== m[1])
        return wpError(404, 'qst_not_found', 'Team not found.');
      const invite = {
        id: nextId++,
        user_id: 17,
        name: String(body.user ?? 'Invited student'),
      };
      t.pending_invites = [
        ...(t.pending_invites ?? []),
        { ...invite, expires_at: iso(Date.now() + 7 * 864e5) },
      ];
      return [201, invite];
    },
  ],
  [
    'POST',
    /^\/quest\/teams\/(\d+)\/lock$/,
    m => {
      const h = hackathonDetail();
      const t = h.my_team;
      if (!t || String(t.id) !== m[1])
        return wpError(404, 'qst_not_found', 'Team not found.');
      t.members = [
        ...(t.members ?? []),
        ...(t.pending_invites ?? []).map(i => ({
          user_id: i.user_id,
          name: i.name,
          role: 'member',
        })),
      ];
      t.pending_invites = [];
      t.status = 'locked';
      h.register_blockers = [];
      h.can_register = true;
      return [200, t];
    },
  ],
  ['GET', /^\/quest\/mentor$/, () => [200, sample('mentor')]],
  [
    'GET',
    /^\/quest\/mentor\/questions\/(\d+)$/,
    m => {
      const t = mentorThread(Number(m[1]));
      return t
        ? [200, t]
        : wpError(404, 'qst_not_found', 'Question not found.');
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/questions$/,
    (_m, { body }) => {
      if (emptyBody(body.body))
        return wpError(422, 'qst_empty_body', 'Write your question first.');
      const context = String(body.context ?? 'general');
      if (context === 'task') {
        const task = mentorTask(Number(body.context_id));
        const existing = task?.thread_id ? mentorThread(task.thread_id) : null;
        if (existing) {
          addToThread(existing, String(body.body));
          return [200, existing];
        }
      }
      const qid = nextId++;
      const t: QuestMentorThreadDto = {
        id: qid,
        subject:
          String(body.subject ?? '').trim() || String(body.body).slice(0, 60),
        context,
        context_id: (body.context_id as number | undefined) ?? null,
        status: 'open',
        awaiting: 'mentor',
        reply_due_at: null,
        last: null,
        unread: false,
        messages: [],
        message_count: 0,
      };
      addToThread(t, String(body.body));
      mentorThreads[qid] = t;
      return [201, t];
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/questions\/(\d+)\/messages$/,
    (m, { body }) => {
      const t = mentorThread(Number(m[1]));
      if (!t) return wpError(404, 'qst_not_found', 'Question not found.');
      if (t.status === 'closed')
        return wpError(
          409,
          'qst_thread_closed',
          'This conversation is closed.',
        );
      if (emptyBody(body.body))
        return wpError(422, 'qst_empty_body', 'Write a message first.');
      addToThread(t, String(body.body));
      return [201, t];
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/questions\/(\d+)\/read$/,
    m => {
      const t = mentorThread(Number(m[1]));
      if (!t) return wpError(404, 'qst_not_found', 'Question not found.');
      t.unread = false;
      return [
        200,
        {
          ok: true,
          id: t.id,
          last_read_message_id: t.messages[t.messages.length - 1]?.id ?? null,
          unread: false,
          server_time: iso(Date.now()),
        },
      ];
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/questions\/(\d+)\/(resolve|reopen)$/,
    m => {
      const t = mentorThread(Number(m[1]));
      if (!t) return wpError(404, 'qst_not_found', 'Question not found.');
      t.status = m[2] === 'resolve' ? 'resolved' : 'open';
      t.awaiting = m[2] === 'resolve' ? 'none' : 'mentor';
      return [200, t];
    },
  ],
  [
    'GET',
    /^\/quest\/mentor\/tasks\/(\d+)$/,
    m => {
      const t = mentorTask(Number(m[1]));
      return t ? [200, t] : wpError(404, 'qst_not_found', 'Task not found.');
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/tasks\/(\d+)\/submit$/,
    (m, { body }) => {
      const t = mentorTask(Number(m[1]));
      if (!t) return wpError(404, 'qst_not_found', 'Task not found.');
      if (!t.can_submit)
        return wpError(
          409,
          'qst_bad_status',
          "This task can't be submitted now.",
        );
      const note = String(body.note ?? '').trim();
      const link = String(body.link ?? '').trim();
      if (!note && !link)
        return wpError(422, 'qst_empty_submission', 'Add a note or a link.');
      t.submissions = [
        {
          version_no: t.submissions.length + 1,
          body: note || null,
          links: link ? [link] : [],
          review_state: null,
          review_comment: null,
          reviewed_at: null,
          created_at: iso(Date.now()),
        },
        ...t.submissions,
      ];
      t.status = 'submitted';
      t.can_submit = false;
      return [201, t];
    },
  ],
  [
    'POST',
    /^\/quest\/mentor\/tasks\/(\d+)\/messages$/,
    (m, { body }) => {
      const t = mentorTask(Number(m[1]));
      if (!t) return wpError(404, 'qst_not_found', 'Task not found.');
      if (emptyBody(body.body))
        return wpError(422, 'qst_empty_body', 'Write a message first.');
      const thread = t.thread_id ? mentorThread(t.thread_id) : null;
      const msg = thread
        ? addToThread(thread, String(body.body))
        : mineMessage(String(body.body));
      t.messages = [...t.messages.filter(x => x.id !== msg.id), msg];
      t.thread_status = 'open';
      return [201, t];
    },
  ],
];

/**
 * Answers a request to the IST API, or null when no route matches.
 * @param url full URL or a path relative to {API_URL}
 */
export function resolveQuestMock(
  method: string,
  url: string,
  rawBody?: unknown,
  authorization?: string | null,
): MockReply | null {
  const token = (authorization ?? '').replace(/^Bearer\s+/i, '');
  const parsed = new URL(url, 'http://mock.local');
  const path = parsed.pathname.replace(/^.*\/wp-json\/ist\/v1/, '');
  let body: Record<string, unknown> = {};
  if (typeof rawBody === 'string' && rawBody) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      body = {};
    }
  } else if (rawBody && typeof rawBody === 'object') {
    body = rawBody as Record<string, unknown>;
  }
  for (const [m, re, handler] of routes) {
    if (m !== method.toUpperCase()) continue;
    const match = re.exec(path);
    if (match) {
      return handler(match, { query: parsed.searchParams, body, token });
    }
  }
  return null;
}
