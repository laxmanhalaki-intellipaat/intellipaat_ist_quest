import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { competeHandlers } from '../../../__mocks__/compete.samples';
import { CompeteScreen } from '../CompeteScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));

beforeEach(() => {
  server.use(...competeHandlers());
  mockNavigate.mockClear();
  jest.spyOn(toast, 'success').mockImplementation(() => undefined);
  jest.spyOn(toast, 'error').mockImplementation(() => undefined);
  jest.spyOn(toast, 'neutral').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('CompeteScreen', () => {
  it('shows the live contest and opens the room', async () => {
    await renderWithProviders(<CompeteScreen />);
    expect(await screen.findByTestId('compete.live')).toBeTruthy();
    expect(screen.getByText('Open for registration')).toBeTruthy();
    // December Long Challenge (running, registered): 0 of 2 solved
    expect(screen.getByTestId('compete.live')).toHaveTextContent(
      'December Long Challenge',
      { exact: false },
    );
    expect(screen.getByTestId('compete.contest.21.capacity')).toHaveTextContent(
      '412 / 600',
      { exact: false },
    );
    // already registered on the server
    expect(screen.getByTestId('compete.contest.3.registered')).toBeTruthy();
    // registration closed: a disabled button, no Register
    const closed = screen.getByTestId('compete.contest.24.closed');
    expect(closed).toBeDisabled();
    expect(closed).toHaveTextContent('Registration closed');
    expect(screen.queryByTestId('compete.contest.24.register')).toBeNull();
    await fireEvent.press(screen.getByTestId('compete.live.join'));
    expect(mockNavigate).toHaveBeenCalledWith('ContestRoom', {
      contestId: '2',
    });
  });

  it('registers through the 3-step sheet (needs "I agree")', async () => {
    const { store } = await renderWithProviders(<CompeteScreen />);
    await fireEvent.press(
      await screen.findByTestId('compete.contest.21.register'),
    );
    expect(screen.getByTestId('compete.register.step')).toHaveTextContent(
      'Step 1 of 3 · Eligibility',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('compete.register.next'));
    expect(screen.getByTestId('compete.register.step')).toHaveTextContent(
      'Your details',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('compete.register.next'));
    await fireEvent.press(screen.getByTestId('compete.register.submit'));
    expect(toast.error).toHaveBeenCalledWith(
      'Please tick "I agree" to continue',
      expect.anything(),
    );
    await fireEvent.press(screen.getByTestId('compete.register.agree'));
    await fireEvent.press(screen.getByTestId('compete.register.submit'));
    expect(await screen.findByTestId('compete.register.done')).toBeTruthy();
    expect(store.getState().compete.registered['21']).toBe(true);
    await fireEvent.press(screen.getByTestId('compete.register.close'));
    expect(screen.getByTestId('compete.contest.21.registered')).toBeTruthy();
    expect(screen.getByTestId('compete.contest.21.capacity')).toHaveTextContent(
      '413 / 600',
      { exact: false },
    );
  });

  it('joins and leaves the waitlist of a full contest, sets a reminder', async () => {
    await renderWithProviders(<CompeteScreen />);
    await fireEvent.press(
      await screen.findByTestId('compete.contest.22.waitlist'),
    );
    expect(
      screen.getByTestId('compete.contest.22.waitlisted'),
    ).toHaveTextContent('Waitlist #4', { exact: false });
    await fireEvent.press(screen.getByTestId('compete.contest.22.waitlist'));
    expect(toast.neutral).toHaveBeenCalledWith(
      'Removed from the waitlist',
      expect.anything(),
    );
    await fireEvent.press(screen.getByTestId('compete.contest.23.remind'));
    expect(toast.success).toHaveBeenCalledWith(
      "We'll remind you when registration opens",
      expect.anything(),
    );
    expect(screen.getByText('Reminder set')).toBeTruthy();
  });

  it('hackathons tab: view details and claim an outside hackathon', async () => {
    await renderWithProviders(<CompeteScreen />);
    await screen.findByTestId('compete.live');
    await fireEvent.press(screen.getByText('Hackathons'));
    const card = screen.getByTestId('compete.hackathon.1');
    expect(card).toHaveTextContent('IST Build Sprint 2027', { exact: false });
    expect(card).toHaveTextContent('By IST Quest team', { exact: false });
    expect(card).toHaveTextContent('28 to 29 Dec · Teams of 2 to 4 · Hybrid', {
      exact: false,
    });
    expect(card).toHaveTextContent('Registration closes Sat, 26 Dec', {
      exact: false,
    });
    expect(card).toHaveTextContent('Mentors drop…', { exact: false });
    expect(screen.getByTestId('compete.hackathon.1.status')).toHaveTextContent(
      'Registration open',
      { exact: false },
    );
    expect(screen.queryByTestId('compete.hackathon.1.registered')).toBeNull();
    await fireEvent.press(screen.getByTestId('compete.hackathon.1.open'));
    expect(mockNavigate).toHaveBeenCalledWith('Hackathon', {
      hackathonId: '1',
    });

    await fireEvent.press(screen.getByTestId('compete.outside.add'));
    await fireEvent.press(screen.getByTestId('compete.outside.submit'));
    expect(toast.error).toHaveBeenCalledWith(
      'Please add the event name',
      expect.anything(),
    );
    await fireEvent.changeText(
      screen.getByTestId('compete.outside.name'),
      'Smart India Hackathon 2026',
    );
    await fireEvent.press(screen.getByText('Finalist'));
    await fireEvent.press(screen.getByTestId('compete.outside.submit'));
    expect(
      await screen.findByTestId('compete.outside.claim'),
    ).toHaveTextContent('Smart India Hackathon 2026 · Finalist', {
      exact: false,
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Sent for checking',
      expect.anything(),
    );
  });

  it('my results tab opens a result; Programs link opens Programs', async () => {
    await renderWithProviders(<CompeteScreen />);
    await screen.findByTestId('compete.live');
    await fireEvent.press(screen.getByText('My results'));
    // Weekly Contest #1: final, 2nd of 4 (rank from /quest/icpc)
    expect(screen.getByTestId('compete.result.1')).toHaveTextContent(
      '2nd of 4',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('compete.result.1'));
    expect(mockNavigate).toHaveBeenCalledWith('ContestResults', {
      contestId: '1',
    });
    await fireEvent.press(screen.getByTestId('compete.programs'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'CompeteTab',
      params: { screen: 'Programs' },
    });
  });
});
