import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { CodeLabScreen } from '../CodeLabScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockDispatch = jest.fn();
const mockRoute: { params: Record<string, string | undefined> } = {
  params: {},
};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    dispatch: mockDispatch,
    addListener: () => () => {},
  }),
  useRoute: () => mockRoute,
}));

// the editor (Run, Submit, drafts) is behind MOBILE_CODING; these tests turn it on
jest.mock('@config/featureFlags', () => ({
  featureFlags: {
    ...jest.requireActual('@config/featureFlags').featureFlags,
    mobileCoding: true,
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockRoute.params = { problemId: '1' };
});

const slow = { timeout: 5000 };

describe('CodeLabScreen (MOBILE_CODING=true)', () => {
  it('shows the question, mode and hints from the API', async () => {
    await renderWithProviders(<CodeLabScreen />);
    expect(await screen.findByText('INPUT AND LIMITS')).toBeTruthy();
    expect(screen.getByText('Two Sum')).toBeTruthy();
    // the sample problem was opened from an assignment
    expect(screen.getByTestId('codelab.mode')).toHaveTextContent(
      'Assignment · due Fri 18 Dec, 11:59 PM IST',
    );
    await fireEvent.press(screen.getByTestId('codelab.hint.hint1.show'));
    expect(screen.getByTestId('codelab.hint.hint1.text')).toHaveTextContent(
      /For each number x you need target - x/,
    );
    await fireEvent.press(screen.getByTestId('codelab.ask'));
    expect(mockNavigate).toHaveBeenCalledWith('Mentor');
  });

  it('runs, fails a submit, gets accepted and opens the next problem', async () => {
    const { store } = await renderWithProviders(<CodeLabScreen />);
    expect(await screen.findByText('main.py')).toBeTruthy();
    // the saved draft replaces the starter
    await waitFor(() =>
      expect(store.getState().codeLab.drafts['1:python']).toMatch(
        /sys.stdin.read/,
      ),
    );

    await fireEvent.press(screen.getByTestId('codelab.run'));
    expect(await screen.findByTestId('codelab.run.summary')).toHaveTextContent(
      /2 \/ 2 test cases passed \(100%\)/,
    );

    await fireEvent.changeText(
      screen.getByTestId('codelab.code'),
      'print("wrong")',
    );
    await fireEvent.press(screen.getByTestId('codelab.submit'));
    expect(
      await screen.findByTestId('codelab.submit.summary', {}, slow),
    ).toHaveTextContent(/Wrong answer · checking stopped at test 2/);
    const tried = store.getState().codeLab.progress['1'].tried;

    await fireEvent.changeText(
      screen.getByTestId('codelab.code'),
      'print(1, 2)',
    );
    await fireEvent.press(screen.getByTestId('codelab.submit'));
    expect(
      await screen.findByText(/Accepted · 35 ms · 8.8 MB/, {}, slow),
    ).toBeTruthy();
    expect(store.getState().codeLab.progress['1']).toMatchObject({
      tried: tried + 1,
      solved: true,
    });

    await fireEvent.press(screen.getByTestId('codelab.next'));
    await waitFor(() =>
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'REPLACE',
          payload: { name: 'CodeLab', params: { problemId: '5' } },
        }),
      ),
    );
  }, 15000);

  it('opens the menu and my submissions', async () => {
    await renderWithProviders(<CodeLabScreen />);
    await fireEvent.press(await screen.findByTestId('codelab.more'));
    await fireEvent.press(screen.getByTestId('codelab.menu.history'));
    expect(screen.getByText('My submissions')).toBeTruthy();
    expect(screen.getByTestId('codelab.submission.0')).toHaveTextContent(
      /Accepted/,
    );
    expect(screen.getByText('Only you can see your code.')).toBeTruthy();
  });

  it('asks before exiting', async () => {
    mockRoute.params = { problemId: '5' };
    await renderWithProviders(<CodeLabScreen />);
    await screen.findByText('Number of Islands');
    await fireEvent.press(screen.getByTestId('codelab.exit'));
    expect(screen.getByText('Exit the coding platform?')).toBeTruthy();
    expect(
      screen.getByText(
        'Your code is saved as a draft. You can come back and continue any time.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('codelab.leave'));
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('turns hints off in contests', async () => {
    mockRoute.params = { problemId: '5', mode: 'contest', contestId: '2' };
    await renderWithProviders(<CodeLabScreen />);
    expect(
      await screen.findByText('Hints are off during contests.'),
    ).toBeTruthy();
    expect(screen.queryByTestId('codelab.ask')).toBeNull();
    expect(screen.getByTestId('codelab.mode')).toHaveTextContent(
      'Contest · hints off · tab switches are noted',
    );
  });

  it('shows a compile error on the Error tab', async () => {
    await renderWithProviders(<CodeLabScreen />);
    await screen.findByText('main.py');
    await fireEvent.changeText(
      screen.getByTestId('codelab.code'),
      '# syntax error here',
    );
    await fireEvent.press(screen.getByTestId('codelab.run'));
    expect(await screen.findByText('SyntaxError: invalid syntax')).toBeTruthy();
  });
});
