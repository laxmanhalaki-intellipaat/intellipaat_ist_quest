module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // zod v4 ships `export * as core from …`, which the RN preset doesn't transform
    '@babel/plugin-transform-export-namespace-from',
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
        alias: {
          '@app': './src/app',
          '@features': './src/features',
          '@ui': './src/ui',
          '@theme': './src/theme',
          '@services': './src/services',
          '@store': './src/store',
          '@hooks': './src/hooks',
          '@utils': './src/utils',
          '@config': './src/config',
          '@assets': './src/assets',
          '@test': './src/test',
        },
      },
    ],
    // Must be listed last (Reanimated 4 / worklets)
    'react-native-worklets/plugin',
  ],
};
