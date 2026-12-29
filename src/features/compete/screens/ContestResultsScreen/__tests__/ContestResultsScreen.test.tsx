import React from 'react';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { ContestResultsScreen } from '../ContestResultsScreen';

const mockNavigate = jest.fn();
let mockParams = { contestId: '1' };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  mockNavigate.mockClear();
  mockParams = { contestId: '1' };
  jest.spyOn(toast, 'success').mockImplementation(() => undefined);
  jest.spyOn(toast, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

/** Weekly Contest #1 before review: ended, result not final, B not solved. */
function provisional() {
  const a = sample('analysis');
  server.use(
    http.get('*/quest/contests/1/analysis', () =>
      HttpResponse.json({
        ...a,
        phase: 'ended',
        result: { ...a.result!, state: 'provisional', solved: 1 },
        problems: a.problems.map(p =>
          p.label === 'B'
            ? {
                ...p,
                history: [{ ...p.history[0], verdict: 'wrong_answer' }],
              }
            : p,
        ),
      }),
    ),
  );
}

describe('ContestResultsScreen', () => {
  it('shows a provisional result problem by problem', async () => {
    provisional();
    await renderWithProviders(<ContestResultsScreen />);
    expect(await screen.findByTestId('results.headline')).toHaveTextContent(
      'You placed 2nd of 4',
      { exact: false },
    );
    expect(screen.getByTestId('results.status')).toHaveTextContent(
      'Not final yet',
      { exact: false },
    );
    expect(screen.getByText('1 of 2')).toBeTruthy();
    expect(screen.getByText('Problems solved · 109 min')).toBeTruthy();
    expect(screen.getByTestId('results.problem.1')).toHaveTextContent(
      'Longest Common Prefix',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('results.practise.link'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'PracticeTab',
    });
  });

  it('sends an appeal', async () => {
    provisional();
    const { store } = await renderWithProviders(<ContestResultsScreen />);
    await fireEvent.press(await screen.findByTestId('results.appeal.open'));
    await fireEvent.press(
      within(screen.getByTestId('results.appeal.about')).getByText(
        'Longest Common Prefix',
      ),
    );
    await fireEvent.changeText(
      screen.getByTestId('results.appeal.text'),
      'My DP passed locally',
    );
    await fireEvent.press(screen.getByTestId('results.appeal.send'));
    expect(toast.success).toHaveBeenCalledWith(
      'Appeal sent. Track it in Progress, Appeals',
      expect.anything(),
    );
    expect(store.getState().compete.appeals).toEqual([
      '1:Longest Common Prefix',
    ]);
    expect(screen.getByTestId('results.appeal.sent')).toBeTruthy();
  });

  it('final results have no appeal button', async () => {
    await renderWithProviders(<ContestResultsScreen />);
    expect(await screen.findByTestId('results.headline')).toHaveTextContent(
      'You placed 2nd of 4',
      { exact: false },
    );
    expect(await screen.findByTestId('results.appeal.closed')).toBeTruthy();
    expect(screen.getByTestId('results.status')).toHaveTextContent('Final', {
      exact: false,
    });
    expect(screen.queryByTestId('results.appeal.open')).toBeNull();
  });
});
