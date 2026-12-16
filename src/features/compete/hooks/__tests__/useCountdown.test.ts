import { act, renderHook } from '@testing-library/react-native';
import { useCountdown } from '../useCountdown';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('useCountdown', () => {
  it('ticks down once a second and stops at 0', async () => {
    const { result } = await renderHook(() => useCountdown(3));
    expect(result.current).toBe(3);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(2);
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(result.current).toBe(0);
  });

  it('clears its interval on unmount', async () => {
    const clear = jest.spyOn(globalThis, 'clearInterval');
    const { unmount } = await renderHook(() => useCountdown(100));
    await unmount();
    expect(clear).toHaveBeenCalled();
    clear.mockRestore();
  });
});
