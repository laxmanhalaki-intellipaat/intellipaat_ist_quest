import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from '../../../primitives/Text';
import { Sheet } from '../Sheet';

// Capture the style Sheet hands to BottomSheetView (the shared mock renders children only).
const mockStyles: unknown[] = [];
jest.mock('@gorhom/bottom-sheet', () => {
  const actual = jest.requireActual('@gorhom/bottom-sheet/mock');
  return {
    ...actual,
    BottomSheetView: (props: { style: unknown; children: React.ReactNode }) => {
      mockStyles.push(props.style);
      return props.children;
    },
  };
});

// Regression: @gorhom/bottom-sheet merges array styles with StyleSheet.compose(a, b),
// which drops a 3rd entry. The safe-area paddingBottom must arrive in ONE flat object,
// otherwise the last row sits under the Android navigation bar.
describe('Sheet', () => {
  it('passes a single flat content style that keeps the bottom safe-area padding', async () => {
    await render(
      <Sheet handle={false}>
        <Text>Body</Text>
      </Sheet>,
    );
    const style = mockStyles[mockStyles.length - 1];
    expect(Array.isArray(style)).toBe(false);
    expect(style).toMatchObject({
      paddingBottom: 16, // safe-area mock bottom inset 0 + 16
      paddingTop: 24, // no-handle variant survives too
      paddingHorizontal: 20,
    });
  });
});
