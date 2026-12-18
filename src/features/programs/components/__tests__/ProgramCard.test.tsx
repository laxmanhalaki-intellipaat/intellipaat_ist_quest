import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import type { Program } from '../../models/programs.types';
import { ProgramCard } from '../ProgramCard';

const program = (over: Partial<Program>): Program => ({
  id: 'gsoc',
  title: 'GSoC Prep',
  subtitle: '',
  icon: 'git',
  tone: 'gr',
  audience: ['student'],
  length: '12 weeks',
  hours: 'individual',
  schedule: '',
  start: '',
  seats: null,
  outcome: '',
  prerequisite: '',
  status: null,
  applyState: 'open',
  applicationLabel: null,
  week: null,
  weeks: null,
  ...over,
});

describe('ProgramCard', () => {
  it('Apply while applications are open', async () => {
    const onPrimary = jest.fn();
    await renderWithProviders(
      <ProgramCard
        program={program({})}
        onDetails={jest.fn()}
        onPrimary={onPrimary}
      />,
    );
    await fireEvent.press(screen.getByTestId('programs.card.gsoc.apply'));
    expect(onPrimary).toHaveBeenCalled();
  });

  it.each([
    ['closed', 'Closed'],
    ['later', 'Opens soon'],
  ] as const)(
    'applications %s: a disabled button, no Apply',
    async (state, label) => {
      const onPrimary = jest.fn();
      await renderWithProviders(
        <ProgramCard
          program={program({ applyState: state })}
          onDetails={jest.fn()}
          onPrimary={onPrimary}
        />,
      );
      expect(screen.queryByTestId('programs.card.gsoc.apply')).toBeNull();
      const btn = screen.getByTestId('programs.card.gsoc.closed');
      expect(btn).toBeDisabled();
      expect(btn).toHaveTextContent(label);
      await fireEvent.press(btn);
      expect(onPrimary).not.toHaveBeenCalled();
    },
  );
});
