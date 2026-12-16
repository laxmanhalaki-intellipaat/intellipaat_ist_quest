import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking, Share } from 'react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { CodeLabScreen } from '../CodeLabScreen';

const mockGoBack = jest.fn();
const mockRoute: { params: Record<string, string | undefined> } = {
  params: {},
};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: mockGoBack,
    dispatch: jest.fn(),
    addListener: () => () => {},
  }),
  useRoute: () => mockRoute,
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockRoute.params = { problemId: '1' };
});

describe('Code Lab, read only (default: no coding on the phone)', () => {
  it('shows the problem and submissions, with no editor, Run or Submit', async () => {
    await renderWithProviders(<CodeLabScreen />);
    expect(await screen.findByText('Two Sum')).toBeTruthy();
    expect(screen.getByTestId('codelab.solveOnWeb')).toBeTruthy();
    expect(screen.getByTestId('codelab.history')).toBeTruthy();
    expect(screen.queryByTestId('codelab.run')).toBeNull();
    expect(screen.queryByTestId('codelab.submit')).toBeNull();
    expect(screen.getByTestId('codelab.mode')).toHaveTextContent(
      /Assignment · due .* · submit on the web/,
    );
  });

  it('opens the problem in the web app with its context', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<CodeLabScreen />);
    await fireEvent.press(await screen.findByTestId('codelab.openWeb'));
    // the sample problem carries its assignment context
    expect(open).toHaveBeenCalledWith(
      'https://web.test.local/ist/quest/problems/two-sum?ctx=assignment&cid=1',
    );
  });

  it('sends a daily quest problem with the quest context', async () => {
    mockRoute.params = { problemId: '3', mode: 'quest', questId: '4' };
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await renderWithProviders(<CodeLabScreen />);
    await fireEvent.press(await screen.findByTestId('codelab.shareLink'));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://web.test.local/ist/quest/problems/reverse-the-words?ctx=mini_quest&cid=4',
      }),
    );
    expect(screen.getByTestId('codelab.mode')).toHaveTextContent(
      'Daily quest · submit on the web to keep your streak',
    );
  });

  it('Back leaves without the exit dialog', async () => {
    await renderWithProviders(<CodeLabScreen />);
    await fireEvent.press(await screen.findByTestId('codelab.back'));
    expect(mockGoBack).toHaveBeenCalled();
  });
});
