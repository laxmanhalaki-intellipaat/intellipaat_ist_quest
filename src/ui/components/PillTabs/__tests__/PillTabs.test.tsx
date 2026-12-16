import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { lightColors } from '@theme';
import { PillTabs } from '../PillTabs';

it('marks the active pill and reports presses', async () => {
  const onChange = jest.fn();
  await render(
    <PillTabs
      tabs={[
        { key: 'a', label: 'Classroom' },
        { key: 'b', label: 'Coding Platform' },
      ]}
      active="a"
      onChange={onChange}
      testID="tabs"
    />,
  );
  expect(screen.getByTestId('tabs.a')).toBeSelected();
  expect(screen.getByText('Classroom')).toHaveStyle({
    color: lightColors.onPrimary,
  });
  await fireEvent.press(screen.getByText('Coding Platform'));
  expect(onChange).toHaveBeenCalledWith('b');
});
