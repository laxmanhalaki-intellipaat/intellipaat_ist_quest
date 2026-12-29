import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { questApi } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { renderWithProviders } from '@test/renderWithProviders';
import { DiagnosticScreen } from '../DiagnosticScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: jest.fn(),
    canGoBack: () => true,
    addListener: () => () => undefined,
  }),
}));

beforeEach(() => mockNavigate.mockClear());
afterEach(() => jest.restoreAllMocks());

// Data: the real GET /quest/diagnostic sample ("Find my level: Programming basics").
describe('DiagnosticScreen', () => {
  it('shows the open check and starts it in the attempt screen', async () => {
    const { store } = await renderWithProviders(<DiagnosticScreen />);
    expect(await screen.findByTestId('diagnostic.title')).toHaveTextContent(
      'Find my level: Programming basics',
    );
    expect(screen.getByTestId('diagnostic.meta')).toHaveTextContent(
      '9 questions · 20 min · 1 attempt',
    );
    expect(screen.getByTestId('diagnostic.window')).toHaveTextContent(
      'Open until 13 Feb 2027',
    );
    expect(screen.getByTestId('diagnostic.skills')).toHaveTextContent(
      'Checks Python and SQL',
    );
    await fireEvent.press(screen.getByTestId('diagnostic.start'));
    expect(mockNavigate).toHaveBeenCalledWith('AssessmentAttempt', {
      assessmentId: '4',
      diagnostic: true,
    });
    // the paper is kept like any assessment attempt (timer, answers, resume)
    expect(store.getState().assessments.attempts['4']).toBeTruthy();
  });

  it('after submitting, shows the suggested level per skill', async () => {
    const paper = await questApi.startDiagnostic();
    await questApi.submitAttempt(paper.attempt_id, {});
    await renderWithProviders(<DiagnosticScreen />);
    expect(
      await screen.findByTestId('diagnostic.result.title'),
    ).toHaveTextContent('Diagnostic result');
    expect(screen.getByText('Your result')).toBeTruthy();
    expect(screen.getByTestId('diagnostic.result.summary')).toHaveTextContent(
      /You scored 0 of 10/,
    );
    expect(
      screen.getByTestId('diagnostic.score.demo-python'),
    ).toHaveTextContent(/0 \/ 5.*0%/);
    expect(screen.getByTestId('diagnostic.areas')).toHaveTextContent(
      /Level 1 · Python/,
    );
    // the only attempt is used
    expect(screen.queryByTestId('diagnostic.retake')).toBeNull();
    expect(
      screen.getByTestId('diagnostic.suggest.demo-python'),
    ).toHaveTextContent(/PythonL1 Beginner/);
    await fireEvent.press(screen.getByTestId('diagnostic.suggest.demo-sql'));
    expect(mockNavigate).toHaveBeenCalledWith(
      'Main',
      {
        screen: 'LearnTab',
        params: { screen: 'Learn', params: { skillId: 'demo-sql' } },
      },
      { pop: true },
    );
    expect(screen.queryByTestId('diagnostic.start')).toBeNull();
  });

  it('says so when no check is open', async () => {
    jest
      .spyOn(questApi, 'diagnostic')
      .mockResolvedValue({ ...sample('diagnostic'), diagnostic: null });
    await renderWithProviders(<DiagnosticScreen />);
    expect(await screen.findByTestId('diagnostic.none')).toBeTruthy();
    expect(screen.queryByTestId('diagnostic.start')).toBeNull();
  });
});
