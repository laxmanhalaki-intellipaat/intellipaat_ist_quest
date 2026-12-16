import React from 'react';
import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { ActivityHeatmap } from '../ActivityHeatmap';

const todayStyle = () =>
  StyleSheet.flatten(screen.getByTestId('progress.heatmap.today').props.style);

describe('ActivityHeatmap', () => {
  it('outlines today in orange until it counts, like the web', async () => {
    await renderWithProviders(
      <ActivityHeatmap days={[0, 100, 0, 60, 0, 0, 0]} />,
    );
    expect(todayStyle()).toMatchObject({
      borderWidth: 2,
      borderColor: '#DD672A',
    });
    expect(
      screen.getByTestId('progress.heatmap').props.accessibilityLabel,
    ).toContain('Nothing yet today.');
  });

  it('fills today normally once it counts', async () => {
    await renderWithProviders(
      <ActivityHeatmap days={[0, 0, 0, 0, 0, 0, 100]} />,
    );
    expect(todayStyle().borderWidth).toBeUndefined();
    expect(
      screen.getByTestId('progress.heatmap').props.accessibilityLabel,
    ).toContain('Today counts already.');
  });
});
