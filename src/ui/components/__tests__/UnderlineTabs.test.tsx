import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { UnderlineTabs } from '../UnderlineTabs';

const tabs = [
  { key: 'material', label: 'Study Material' },
  { key: 'assignments', label: 'Assignments' },
  { key: 'live', label: 'Live Recordings', count: 3 },
  { key: 'lessons', label: 'Videos' },
];

describe('UnderlineTabs', () => {
  it('scrollable: a horizontal scroller with every tab; tapping changes tab', async () => {
    const onChange = jest.fn();
    await render(
      <UnderlineTabs
        tabs={tabs}
        active="material"
        onChange={onChange}
        scrollable
        testID="t"
      />,
    );
    expect(screen.getByTestId('t').props.horizontal).toBe(true);
    expect(screen.getByTestId('t.material')).toBeSelected();
    await fireEvent.press(screen.getByTestId('t.lessons'));
    expect(onChange).toHaveBeenCalledWith('lessons');
  });

  it('default: a plain row, not a scroller', async () => {
    await render(
      <UnderlineTabs
        tabs={tabs}
        active="live"
        onChange={jest.fn()}
        testID="t"
      />,
    );
    expect(screen.getByTestId('t').props.horizontal).toBeUndefined();
    expect(screen.getByTestId('t.live')).toBeSelected();
  });
});
