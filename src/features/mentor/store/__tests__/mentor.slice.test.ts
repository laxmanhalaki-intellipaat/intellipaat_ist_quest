import { questApi } from '@services/api/quest';
import { resetQuestMock } from '@services/api/quest/questMock';
import { createTestStore } from '@test/createTestStore';
import {
  askQuestion,
  fetchMentor,
  fetchThread,
  markThreadRead,
  selectMentorThread,
  selectUnreadMentorCount,
  sendReply,
  setSolved,
  submitTask,
} from '../mentor.slice';

// Data: the real GET /quest/mentor, /questions/1 and /tasks/2 samples, served
// by the mock, which keeps the writes like the server does.
const loaded = async () => {
  const store = createTestStore();
  await store.dispatch(fetchMentor());
  return store;
};
const thread = (store: Awaited<ReturnType<typeof loaded>>, id: string) =>
  selectMentorThread(id)(store.getState())!;

beforeEach(() => resetQuestMock());

describe('mentor slice', () => {
  it('loads the full conversation of a thread', async () => {
    const store = await loaded();
    expect(thread(store, 'q-1').full).toBe(false);
    await store.dispatch(fetchThread({ threadId: 'q-1' }));
    expect(thread(store, 'q-1')).toMatchObject({ full: true });
    expect(thread(store, 'q-1').messages).toHaveLength(2);
  });

  it('marks read on the server and at once on screen', async () => {
    const store = await loaded();
    // q-1 and task-2 (the same thread) are unread
    expect(selectUnreadMentorCount(store.getState())).toBe(2);
    await store.dispatch(markThreadRead('q-1'));
    expect(thread(store, 'q-1').unread).toBe(false);
    expect((await questApi.mentorQuestion(1)).unread).toBe(false);
  });

  it('a reply goes to the server and waits for the mentor', async () => {
    const store = await loaded();
    await store.dispatch(sendReply({ threadId: 'q-1', text: 'Thanks, done.' }));
    const t = thread(store, 'q-1');
    expect(t.status).toBe('waiting');
    expect(t.messages.at(-1)).toMatchObject({
      from: 'me',
      text: 'Thanks, done.',
    });
  });

  it('marks a question solved and reopens it', async () => {
    const store = await loaded();
    await store.dispatch(setSolved({ threadId: 'q-1', solved: true }));
    expect(thread(store, 'q-1').status).toBe('solved');
    await store.dispatch(setSolved({ threadId: 'q-1', solved: false }));
    expect(thread(store, 'q-1').status).toBe('waiting');
  });

  it('submits a task for review as a new version', async () => {
    const store = await loaded();
    await store.dispatch(
      submitTask({ threadId: 'task-2', text: 'Added the test' }),
    );
    const t = thread(store, 'task-2');
    expect(t).toMatchObject({ status: 'review', canSubmit: false });
    expect(t.messages.find(m => m.id === 'task-2-v2-note')).toMatchObject({
      from: 'me',
      text: 'Added the test',
    });
  });

  it('asks a new question and lists it first among questions', async () => {
    const store = await loaded();
    const r = await store.dispatch(
      askQuestion('How do I pick between a list and a set?'),
    );
    expect(askQuestion.fulfilled.match(r)).toBe(true);
    const threads = store.getState().mentor.data!.threads;
    const first = threads.find(t => t.type === 'question')!;
    expect(first).toMatchObject({
      title: 'How do I pick between a list and a set?',
      status: 'waiting',
      full: true,
    });
  });

  it("passes on the server's reason when a write fails", async () => {
    const store = await loaded();
    const r = await store.dispatch(sendReply({ threadId: 'q-1', text: '   ' }));
    expect(sendReply.rejected.match(r)).toBe(true);
    expect(r.payload).toBe('Write a message first.');
  });
});
