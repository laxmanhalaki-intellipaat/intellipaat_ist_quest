import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { lightColors } from '@theme';
import { Badge } from '../Badge';
import { Chip } from '../Chip';
import { DataTable } from '../DataTable';
import { DateBadge } from '../DateBadge';
import { DateStepper } from '../DateStepper';
import { ErrorState } from '../ErrorState';
import { ProgressBar } from '../ProgressBar';

describe('@ui components', () => {
  it('ProgressBar clamps and exposes its value', async () => {
    await render(<ProgressBar value={1.4} tone="danger" testID="bar" />);
    expect(screen.getByTestId('bar')).toHaveAccessibilityValue({ now: 100 });
    expect(screen.getByTestId('bar.fill')).toHaveStyle({
      width: '100%',
      backgroundColor: lightColors.danger,
    });
  });

  it('DateBadge renders month / day / weekday', async () => {
    await render(<DateBadge date="2026-10-07T14:00:00" />);
    expect(screen.getByText('Oct')).toBeOnTheScreen(); // uppercased by style
    expect(screen.getByText('7')).toBeOnTheScreen();
    expect(screen.getByText('Wed')).toBeOnTheScreen();
  });

  it('DateStepper calls prev / next and labels its buttons', async () => {
    const onPrev = jest.fn();
    const onNext = jest.fn();
    await render(<DateStepper label="Today" onPrev={onPrev} onNext={onNext} />);
    await fireEvent.press(screen.getByLabelText('Previous day'));
    await fireEvent.press(screen.getByLabelText('Next day'));
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('DataTable renders headers, values and NA for empty cells', async () => {
    await render(
      <DataTable
        columns={[
          {
            key: 's',
            title: 'Subjects',
            value: (r: { s: string; u: number | null }) => r.s,
          },
          {
            key: 'u',
            title: 'Unit 1',
            width: 54,
            align: 'right',
            value: r => r.u,
          },
        ]}
        rows={[
          { s: 'Data Science', u: null },
          { s: 'Networks', u: 44 },
        ]}
        keyExtractor={r => r.s}
      />,
    );
    expect(screen.getByText('Subjects')).toBeOnTheScreen();
    expect(screen.getByText('NA')).toHaveStyle({
      color: lightColors.textMuted,
    });
    expect(screen.getByText('44')).toBeOnTheScreen();
  });

  it('Badge hides at 0 and caps at max', async () => {
    const { rerender } = await render(<Badge count={0} testID="b" />);
    expect(screen.queryByTestId('b')).toBeNull();
    await rerender(<Badge count={120} testID="b" />);
    expect(screen.getByText('99+')).toBeOnTheScreen();
  });

  it('Chip uses AA-safe text colour for its tone', async () => {
    await render(<Chip label="Overall 86%" tone="success" />);
    expect(screen.getByText('Overall 86%')).toHaveStyle({
      color: lightColors.successText,
    });
  });

  it('ErrorState retries', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState message="Network down" onRetry={onRetry} />);
    await fireEvent.press(screen.getByText('Retry'));
    expect(onRetry).toHaveBeenCalled();
  });
});
