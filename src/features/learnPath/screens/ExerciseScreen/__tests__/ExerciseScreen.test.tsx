import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { Linking } from 'react-native';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { ExerciseScreen } from '../ExerciseScreen';

let mockParams: { exerciseId: string; pathId?: number };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    canGoBack: () => true,
  }),
  useRoute: () => ({ params: mockParams }),
}));

let openURL: jest.SpyInstance;
beforeEach(() => {
  resetQuestMock();
  jest.restoreAllMocks();
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});

const serveExercise = (id: number, patch: Record<string, unknown>) =>
  server.use(
    http.get(`*/wp-json/ist/v1/lp/exercise/${id}`, () =>
      HttpResponse.json({ ...sample('lpExercise'), id, ...patch }),
    ),
  );

describe('ExerciseScreen', () => {
  it('PDF: shows the text, opens the document and marks it done', async () => {
    mockParams = { exerciseId: '4', pathId: 1 };
    await renderWithProviders(<ExerciseScreen />);
    expect(await screen.findByTestId('lpExercise.title')).toHaveTextContent(
      'Think Python: Chapters 1 and 2',
    );
    expect(
      screen.getByText('Python Foundations · Getting started'),
    ).toBeTruthy();
    expect(screen.getByTestId('lpExercise.meta')).toHaveTextContent(
      'PDF · ~30 min · 20 XP',
    );
    expect(screen.getByText(/Read chapter 1/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lpExercise.openDocument'));
    expect(openURL).toHaveBeenCalledWith(
      'https://greenteapress.com/thinkpython2/thinkpython2.pdf',
    );
    await fireEvent.press(screen.getByTestId('lpExercise.markDone'));
    expect(await screen.findByTestId('lpExercise.done')).toHaveTextContent(
      'Done · +20 XP',
    );
    expect(screen.queryByTestId('lpExercise.markDone')).toBeNull();
  });

  it('video: Watch video opens YouTube', async () => {
    mockParams = { exerciseId: '1', pathId: 1 };
    await renderWithProviders(<ExerciseScreen />);
    await fireEvent.press(await screen.findByText('Watch video'));
    expect(openURL).toHaveBeenCalledWith(
      'https://www.youtube.com/watch?v=kqtD5dpn9C8',
    );
    // already done
    expect(screen.getByTestId('lpExercise.done')).toHaveTextContent(
      'Done · +25 XP',
    );
  });

  it('quiz: shows the submitted result and the right answers', async () => {
    mockParams = { exerciseId: '3', pathId: 1 };
    await renderWithProviders(<ExerciseScreen />);
    expect(await screen.findByTestId('lpQuiz.result')).toHaveTextContent(
      /4 of 5 · 80% · \+48 XP/,
    );
    expect(screen.getByTestId('lpQuiz.q.4.verdict')).toHaveTextContent('Wrong');
    expect(screen.getByTestId('lpQuiz.q.1.verdict')).toHaveTextContent(
      'Correct',
    );
    expect(screen.getByTestId('lpQuiz.q.4.o.1')).toHaveProp(
      'accessibilityLabel',
      'str, correct answer',
    );
    expect(screen.getByTestId('lpQuiz.q.4.o.3')).toHaveProp(
      'accessibilityLabel',
      'It depends on what the user types, your answer, wrong',
    );
    expect(screen.getByText('Choose all that apply')).toBeTruthy();
    expect(screen.queryByTestId('lpQuiz.submit')).toBeNull();
  });

  it('quiz: answers every question, then submits once', async () => {
    serveExercise(6, {
      title: 'Quiz: Conditions and Loops',
      type: 'mcq',
      kind: 'mcq',
      baseXp: 60,
      pdfUrl: null,
      contentHtml: '',
      quizId: 2,
    });
    mockParams = { exerciseId: '6', pathId: 1 };
    await renderWithProviders(<ExerciseScreen />);
    expect(
      await screen.findByText('3 questions. You can submit only once.'),
    ).toBeTruthy();
    expect(screen.getByTestId('lpQuiz.submit')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('lpQuiz.q.1.o.1'));
    await fireEvent.press(screen.getByTestId('lpQuiz.q.2.o.2'));
    expect(screen.getByText('Answer 1 more question to submit.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lpQuiz.q.3.o.0'));
    await fireEvent.press(screen.getByTestId('lpQuiz.submit'));
    expect(await screen.findByTestId('lpQuiz.result')).toHaveTextContent(
      /2 of 3 · 67% · \+40 XP/,
    );
    expect(screen.getByTestId('lpQuiz.q.3.verdict')).toHaveTextContent('Wrong');
    expect(screen.getByTestId('lpExercise.meta')).toHaveTextContent(
      /40 \/ 60 XP$/,
    );
  });

  it('code: points to the web', async () => {
    serveExercise(7, {
      title: 'Write FizzBuzz',
      type: 'code',
      kind: 'code',
      pdfUrl: null,
      labId: 3,
    });
    mockParams = { exerciseId: '7', pathId: 1 };
    await renderWithProviders(<ExerciseScreen />);
    expect(await screen.findByTestId('lpExercise.code')).toHaveTextContent(
      /Code exercises open on the web for now/,
    );
    expect(screen.queryByTestId('lpExercise.markDone')).toBeNull();
    await fireEvent.press(screen.getByTestId('lpExercise.solveOnWeb'));
    expect(openURL).toHaveBeenCalledWith(
      expect.stringMatching(/\/quest\/learn\/exercise\/7\?path=1$/),
    );
  });

  it('shows why a locked exercise cannot open', async () => {
    mockParams = { exerciseId: '5', pathId: 1 };
    await renderWithProviders(<ExerciseScreen />);
    expect(await screen.findByTestId('lpExercise.locked')).toHaveTextContent(
      /Complete the earlier exercises first\./,
    );
  });
});
