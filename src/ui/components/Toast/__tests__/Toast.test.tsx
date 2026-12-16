import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { WifiOff } from 'lucide-react-native';
import ToastLib from 'react-native-toast-message';
import { lightColors } from '@theme';
import { toast, toastPresets } from '../toast';
import { ToastMessage } from '../ToastMessage';

describe('ToastMessage', () => {
  it('renders the message on the dark pill with the variant disc colour', async () => {
    await render(
      <ToastMessage message="Event added to your calendar" variant="success" />,
    );
    expect(screen.getByText('Event added to your calendar')).toBeOnTheScreen();
    expect(screen.getByTestId('toast')).toHaveStyle({
      backgroundColor: lightColors.toastBg,
    });
    expect(screen.getByTestId('toast.icon')).toHaveStyle({
      backgroundColor: lightColors.toastSuccess,
    });
    expect(screen.queryByTestId('toast.action')).toBeNull();
  });

  it.each([
    ['error', lightColors.toastError],
    ['warning', lightColors.toastWarning],
    ['neutral', lightColors.toastNeutral],
  ] as const)('uses the %s disc colour', async (variant, color) => {
    await render(<ToastMessage message="x" variant={variant} icon={WifiOff} />);
    expect(screen.getByTestId('toast.icon')).toHaveStyle({
      backgroundColor: color,
    });
  });

  it('shows an orange action and calls it on press', async () => {
    const onPress = jest.fn();
    await render(
      <ToastMessage
        message="Event deleted"
        variant="neutral"
        action={{ label: 'Undo', onPress }}
      />,
    );
    expect(screen.getByText('Undo')).toHaveStyle({
      color: lightColors.toastAction,
    });
    await fireEvent.press(screen.getByLabelText('Undo'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('toast API', () => {
  const show = jest.spyOn(ToastLib, 'show').mockImplementation(() => {});
  afterEach(() => show.mockClear());
  const last = () => show.mock.calls[show.mock.calls.length - 1][0];

  it('shows a 4 s bottom toast above the tab bar by default', () => {
    toast.success('Saved');
    expect(last()).toMatchObject({
      type: 'app',
      text1: 'Saved',
      position: 'bottom',
      visibilityTime: 4000,
      props: { variant: 'success' },
    });
  });

  it('placement "bottom" sits lower than "aboveTabBar"', () => {
    toast.success('a');
    const tabOffset = last().bottomOffset!;
    toast.success('b', { placement: 'bottom' });
    expect(last().bottomOffset!).toBeLessThan(tabOffset);
  });

  it('presets use the design copy, variant and actions', () => {
    const onUndo = jest.fn();
    toastPresets.replySent('IST-20418');
    expect(last()).toMatchObject({
      text1: 'Reply sent · Ticket #IST-20418',
      props: { variant: 'success' },
    });

    toastPresets.eventDeleted(onUndo);
    expect(last()).toMatchObject({
      text1: 'Event deleted',
      props: { variant: 'neutral', action: { label: 'Undo' } },
    });

    toastPresets.offline();
    expect(last()).toMatchObject({
      text1: "You're offline. Showing saved data.",
      props: { variant: 'error', action: undefined },
    });

    toastPresets.paymentVerifying();
    expect(last()).toMatchObject({ props: { variant: 'warning' } });
  });
});
