import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { ThemeContext, darkTheme, lightColors, typography } from '@theme';
import { Text } from '../Text';

it('renders with variant and colour tokens (light by default)', async () => {
  await render(
    <Text variant="title" color="primary">
      Hello
    </Text>,
  );
  expect(screen.getByText('Hello')).toHaveStyle({
    fontSize: typography.title.fontSize,
    color: lightColors.primary,
  });
});

it('uses the dark palette inside a dark theme', async () => {
  await render(
    <ThemeContext.Provider value={darkTheme}>
      <Text>Dark</Text>
    </ThemeContext.Provider>,
  );
  expect(screen.getByText('Dark')).toHaveStyle({
    color: darkTheme.colors.textPrimary,
  });
});
