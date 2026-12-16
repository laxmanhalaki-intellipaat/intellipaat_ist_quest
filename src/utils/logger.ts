const verbose = __DEV__ && typeof jest === 'undefined';

export const logger = {
  debug: (...args: unknown[]) => verbose && console.log(...args),
  warn: (...args: unknown[]) => verbose && console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};
