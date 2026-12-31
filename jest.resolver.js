const rnResolver = require('@react-native/jest-preset/jest/resolver');
const reanimatedResolver = require('react-native-reanimated/jest/resolver');

/**
 * Jest takes one resolver. Reanimated's (it covers worklets too) skips the
 * native files; run it on top of the React Native preset's own.
 */
module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    defaultResolver: (req, opts) =>
      rnResolver(req, { ...opts, defaultResolver: options.defaultResolver }),
  });
