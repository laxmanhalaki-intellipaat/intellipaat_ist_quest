/**
 * UI-first stand-in for an API call: resolves with fixture data after a short
 * delay (none in Jest), so screens show their loading state. Replace each call
 * with the real apiClient request when its API is ready; the return type stays.
 */
const isJest = typeof jest !== 'undefined';

export function fromFixture<T>(build: () => T, delayMs = 450): Promise<T> {
  return new Promise(resolve =>
    setTimeout(() => resolve(build()), isJest ? 0 : delayMs),
  );
}
