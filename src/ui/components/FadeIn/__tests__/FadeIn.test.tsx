import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { FadeIn } from '../FadeIn';

describe('FadeIn', () => {
  it('renders its children, starting transparent and slightly lowered', async () => {
    await render(
      <FadeIn testID="fade" offset={8}>
        <Text>Content</Text>
      </FadeIn>,
    );
    expect(screen.getByText('Content')).toBeOnTheScreen();
    // (native-driver animation; the end state isn't observable in Jest)
    expect(screen.getByTestId('fade')).toHaveStyle({
      opacity: 0,
      transform: [{ translateY: 8 }],
    });
  });
});
