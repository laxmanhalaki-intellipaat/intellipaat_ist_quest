import type {
  QuestAssignmentDto,
  QuestMentorDto,
  QuestMentorMeetingDto,
  QuestMentorMessageDto,
  QuestMentorMilestoneDto,
  QuestMentorQuestionDto,
  QuestMentorTaskDetailDto,
  QuestMentorThreadDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import { initials } from '@utils/string';
import type {
  FacultyAssignment,
  ItemTone,
  MentorMeeting,
  MentorMessage,
  MentorMilestone,
  MentorOverview,
  MentorThread,
  ThreadStatus,
} from '../models/mentor.types';

type TaskDto = QuestMentorDto['tasks'][number];
type QuestionDto = QuestMentorQuestionDto;

/** "Today, 10:05 AM" · "Yesterday, 8:12 PM" · "Sun, 13 Dec, 4:00 PM" (India time). */
export function stamp(
  iso: string | null | undefined,
  now = Date.now(),
): string {
  if (!iso) return '';
  const d = toIst(iso);
  const today = toIst(now).startOf('day');
  const days = today.diff(d.startOf('day'), 'day');
  const time = d.format('h:mm A');
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${d.format('ddd, D MMM')}, ${time}`;
}

const TASK_STATUS: Record<string, ThreadStatus> = {
  assigned: 'todo',
  in_progress: 'todo',
  blocked: 'todo',
  submitted: 'review',
  in_review: 'review',
  changes_requested: 'changes',
  approved: 'done',
  completed: 'done',
};

const TASK_TYPE: Record<string, string> = {
  pull_request: 'Open-source task',
  document: 'Document',
  general: 'Program task',
};

/** Tasks that can be sent for review (the server's `can_submit` in the detail). */
const SUBMITTABLE = new Set(['assigned', 'in_progress', 'changes_requested']);

function toTask(t: TaskDto, now: number, thread?: QuestionDto): MentorThread {
  const messages: MentorMessage[] = [];
  if (t.review?.submitted_at) {
    messages.push({
      id: `task-${t.id}-sent`,
      from: 'system',
      time: '',
      text: `Submitted ${stamp(t.review.submitted_at, now)}`,
    });
  }
  if (t.review?.comment) {
    messages.push({
      id: `task-${t.id}-review`,
      from: 'mentor',
      time: stamp(t.review.reviewed_at, now),
      text: t.review.comment,
    });
  }
  if (t.blocked_reason) {
    messages.push({
      id: `task-${t.id}-blocked`,
      from: 'system',
      time: '',
      text: `Blocked: ${t.blocked_reason}`,
    });
  }
  return {
    id: `task-${t.id}`,
    type: 'task',
    serverId: t.id,
    questionId: thread?.id ?? null,
    canSubmit: SUBMITTABLE.has(t.status),
    full: false,
    title: t.title,
    subtitle: TASK_TYPE[t.type] ?? 'Task',
    due: t.due_at ? `Due ${toIst(t.due_at).format('ddd, D MMM')}` : null,
    status: TASK_STATUS[t.status] ?? 'todo',
    unread: thread?.unread ?? false,
    updated: stamp(
      t.review?.reviewed_at ?? t.review?.submitted_at ?? t.due_at,
      now,
    ),
    problemId: null,
    // program tasks have no Quest detail route yet
    programTaskId: null,
    brief: t.description,
    messages,
  };
}

const CONTEXT: Record<string, string> = {
  task: 'About a task',
  milestone: 'About a milestone',
  general: 'General question',
};

function questionStatus(
  q: Pick<QuestionDto, 'status' | 'awaiting'>,
): ThreadStatus {
  if (q.status === 'resolved' || q.status === 'closed') return 'solved';
  return q.awaiting === 'mentee' ? 'answered' : 'waiting';
}

function toQuestion(q: QuestionDto, now: number): MentorThread {
  const messages: MentorMessage[] = [];
  const earlier = q.messages - (q.last ? 1 : 0);
  if (earlier > 0) {
    messages.push({
      id: `q-${q.id}-earlier`,
      from: 'system',
      time: '',
      text: `${earlier} earlier message${earlier > 1 ? 's' : ''}`,
    });
  }
  if (q.last) {
    messages.push({
      id: `q-${q.id}-last`,
      from: q.last.mine ? 'me' : 'mentor',
      time: stamp(q.last.at, now),
      text: q.last.body,
    });
  }
  return {
    id: `q-${q.id}`,
    type: 'question',
    serverId: q.id,
    questionId: q.id,
    canSubmit: false,
    full: false,
    title: q.subject,
    subtitle: CONTEXT[q.context] ?? 'Question',
    due: null,
    status: questionStatus(q),
    unread: q.unread,
    updated: stamp(q.last?.at, now),
    problemId: null,
    programTaskId: null,
    brief: null,
    messages,
  };
}

/**
 * "24 Dec 2026, 11:30 am" (India time, as on the web). A no-break space keeps
 * "am" / "pm" with its time when the line wraps.
 */
const dateTime = (iso: string) =>
  toIst(iso).format('D MMM YYYY, h:mm[\u00A0]a');

const joinParts = (...parts: (string | null | undefined)[]) =>
  parts.filter(Boolean).join(' · ');

/** An unknown status from the server: "on_hold" → "On hold". */
const plainStatus = (s: string): [string, ItemTone] => {
  const text = s.replace(/_/g, ' ');
  return [text.charAt(0).toUpperCase() + text.slice(1), 'neutral'];
};

// labels and colours as on the web's My mentor page
const MEETING_STATUS: Record<string, [string, ItemTone]> = {
  scheduled: ['Planned', 'primary'],
  rescheduled: ['Moved', 'warning'],
  completed: ['Done', 'success'],
  missed: ['Missed', 'danger'],
  cancelled: ['Cancelled', 'neutral'],
};

const MILESTONE_STATUS: Record<string, [string, ItemTone]> = {
  planned: ['Planned', 'neutral'],
  in_progress: ['In progress', 'primary'],
  submitted: ['Submitted', 'primary'],
  approved: ['Done', 'success'],
  missed: ['Missed', 'danger'],
};

function toMeeting(m: QuestMentorMeetingDto): MentorMeeting {
  // still "scheduled" after its time: nobody recorded what happened
  const past =
    !m.upcoming && (m.status === 'scheduled' || m.status === 'rescheduled');
  const [status, tone]: [string, ItemTone] = past
    ? ['Past', 'neutral']
    : MEETING_STATUS[m.status] ?? plainStatus(m.status);
  return {
    id: String(m.id),
    when: dateTime(m.starts_at),
    detail: joinParts(`${m.duration_minutes} min with ${m.mentor}`, m.cohort),
    status,
    tone,
    joinUrl: m.meeting_url || null,
  };
}

function toMilestone(m: QuestMentorMilestoneDto): MentorMilestone {
  const [status, tone]: [string, ItemTone] = m.overdue
    ? ['Overdue', 'danger']
    : MILESTONE_STATUS[m.status] ?? plainStatus(m.status);
  return {
    id: String(m.id),
    title: m.title,
    detail: joinParts(
      m.due_at ? `due ${dateTime(m.due_at)}` : 'no due date',
      m.cohort,
    ),
    status,
    tone,
  };
}

function toFacultyAssignment(a: QuestAssignmentDto): FacultyAssignment {
  const p = a.progress;
  const total = p?.total ?? a.problems.length;
  const due = p?.extended_due_at ?? a.due_at;
  return {
    id: String(a.id),
    title: a.title,
    detail: joinParts(
      `${p?.solved ?? 0} of ${total} ${
        total === 1 ? 'problem' : 'problems'
      } solved`,
      due ? `due ${dateTime(due)}` : null,
    ),
    done: p?.done ?? p?.status === 'completed',
  };
}

/**
 * GET /quest/mentor → the My mentor screen. The goal, check-in and notes
 * cards are hidden and have no API; they stay empty.
 */
export function toMentorOverview(
  dto: QuestMentorDto,
  now = Date.now(),
): MentorOverview {
  const m = dto.mentor;
  const name = m?.name ?? 'No mentor yet';
  return {
    mentor: {
      name,
      firstName: m ? name.split(/\s+/)[0] : 'your mentor',
      initials: m ? initials(name) : '?',
      replyNote: m
        ? 'Your mentor · usually replies within 24 working hours'
        : 'A mentor is assigned when you join a program',
    },
    goal: { percent: 0, title: '', note: '', stages: [] },
    checkIn: { when: '', note: '', link: '' },
    lastNotes: { date: '', items: [] },
    allNotes: [],
    meetings: (dto.meetings ?? []).map(toMeeting),
    milestones: (dto.milestones ?? []).map(toMilestone),
    assignments: (dto.assignments ?? []).map(toFacultyAssignment),
    threads: [
      ...dto.tasks.map(t =>
        toTask(
          t,
          now,
          dto.questions.find(
            q => q.context === 'task' && q.context_id === t.id,
          ),
        ),
      ),
      ...dto.questions.map(q => toQuestion(q, now)),
    ],
  };
}

const toMessage = (
  m: QuestMentorMessageDto,
  key: string,
  now: number,
): MentorMessage => ({
  id: m.id != null ? `m-${m.id}` : key,
  from: m.mine ? 'me' : 'mentor',
  time: stamp(m.at, now),
  text: m.body,
});

/** GET /quest/mentor/questions/{id} (and each write) → the full conversation. */
export function toQuestionThread(
  dto: QuestMentorThreadDto,
  now = Date.now(),
): MentorThread {
  return {
    ...toQuestion({ ...dto, messages: dto.message_count }, now),
    full: true,
    messages: dto.messages.map((m, i) => toMessage(m, `q-${dto.id}-${i}`, now)),
  };
}

/**
 * GET /quest/mentor/tasks/{id} (and each write) → the task's conversation:
 * every version sent for review, the mentor's review of it, and the
 * messages about the task, oldest first.
 */
export function toTaskThread(
  dto: QuestMentorTaskDetailDto,
  now = Date.now(),
): MentorThread {
  const events: { at: string; msg: MentorMessage }[] = [];
  dto.submissions.forEach(sub => {
    const v = `task-${dto.id}-v${sub.version_no}`;
    const sent = [sub.body?.trim(), ...sub.links].filter(Boolean).join('\n');
    events.push({
      at: sub.created_at,
      msg: {
        id: `${v}-sent`,
        from: 'system',
        time: '',
        text: `Version ${sub.version_no} sent for review · ${stamp(
          sub.created_at,
          now,
        )}`,
      },
    });
    if (sent) {
      events.push({
        at: sub.created_at,
        msg: {
          id: `${v}-note`,
          from: 'me',
          time: stamp(sub.created_at, now),
          text: sent,
        },
      });
    }
    if (sub.review_comment && sub.reviewed_at) {
      events.push({
        at: sub.reviewed_at,
        msg: {
          id: `${v}-review`,
          from: 'mentor',
          time: stamp(sub.reviewed_at, now),
          text: sub.review_comment,
        },
      });
    }
  });
  dto.messages.forEach((m, i) =>
    events.push({ at: m.at, msg: toMessage(m, `task-${dto.id}-m${i}`, now) }),
  );
  // stable: a version's "sent" line stays before its note
  const ordered = events
    .map((e, i) => ({ ...e, i, t: Date.parse(e.at) || 0 }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map(e => e.msg);
  if (dto.blocked_reason) {
    ordered.push({
      id: `task-${dto.id}-blocked`,
      from: 'system',
      time: '',
      text: `Blocked: ${dto.blocked_reason}`,
    });
  }
  const base = toTask(dto, now);
  return {
    ...base,
    questionId: dto.thread_id,
    canSubmit: dto.can_submit,
    unread: dto.unread,
    full: true,
    messages: ordered,
  };
}
