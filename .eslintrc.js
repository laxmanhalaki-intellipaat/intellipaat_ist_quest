const el = type => ({ element: { type } });
const p = (from, to) => ({ from: el(from), allow: { to: { element: { types: to } } } });

module.exports = {
  root: true,
  extends: ['@react-native'],
  plugins: ['import', 'boundaries'],
  settings: {
    'import/resolver': { typescript: { project: './tsconfig.json' } },
    'boundaries/include': ['src/**/*'],
    'boundaries/elements': [
      { type: 'app', pattern: 'src/app/**' },
      { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
      { type: 'ui', pattern: 'src/ui/**' },
      { type: 'store', pattern: 'src/store/**' },
      { type: 'services', pattern: 'src/services/**' },
      { type: 'hooks', pattern: 'src/hooks/**' },
      { type: 'utils', pattern: 'src/utils/**' },
      { type: 'theme', pattern: 'src/theme/**' },
      { type: 'config', pattern: 'src/config/**' },
      { type: 'types', pattern: 'src/types/**' },
      { type: 'assets', pattern: 'src/assets/**' },
      { type: 'test', pattern: 'src/test/**' },
    ],
  },
  rules: {
    'react-native/no-inline-styles': 'warn',
    // Colours must come from useTheme()/makeStyles() so dark mode works.
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@theme',
            importNames: ['palette', 'lightColors', 'darkColors'],
            message: 'Use useTheme().colors or makeStyles(t => …) so the component follows light/dark mode.',
          },
        ],
      },
    ],
    'import/no-cycle': ['warn', { maxDepth: 3 }],
    'import/order': [
      'warn',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        pathGroups: [
          { pattern: 'react', group: 'builtin', position: 'before' },
          { pattern: '@{app,features,ui,theme,services,store,hooks,utils,config,assets,test}{,/**}', group: 'internal' },
        ],
        pathGroupsExcludedImportTypes: ['react'],
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
    // Dependency rule: app → features → ui/services/store/hooks/utils/theme.
    // Features may use other features only through their public index.ts.
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        policies: [
          p('app', ['app', 'ui', 'store', 'services', 'hooks', 'utils', 'theme', 'config', 'types', 'assets']),
          p('feature', ['ui', 'store', 'services', 'hooks', 'utils', 'theme', 'config', 'types', 'assets']),
          p('store', ['store', 'services', 'utils', 'config', 'types']),
          p('ui', ['ui', 'theme', 'utils', 'types', 'assets']),
          p('hooks', ['hooks', 'store', 'services', 'utils', 'config', 'types']),
          p('services', ['services', 'utils', 'config', 'types']),
          p('utils', ['utils', 'types']),
          p('theme', ['theme']),
          p('config', ['config', 'types']),
          // files inside the same feature can import each other freely
          { from: el('feature'), allow: { dependency: { relationship: { to: 'internal' } } } },
          // app, store and other features reach a feature only via its index.ts
          {
            from: { element: { types: ['app', 'store', 'feature'] } },
            allow: { to: { element: { type: 'feature', internalPath: 'index.ts' } } },
          },
          // dev-only runtime mocks are wired from app/bootstrap/mockApi.ts
          {
            from: el('app'),
            allow: { to: { element: { type: 'feature', internalPath: '__mocks__/*.mockApi.ts' } } },
          },
        ],
      },
    ],
  },
  overrides: [
    {
      // Typography comes only from src/theme/typography.ts (<Text variant> or
      // t.typography.x) so sizes can be changed globally. monoFamily is allowed
      // for code. Tests and mocks are exempt.
      files: ['src/features/**/*.{ts,tsx}'],
      excludedFiles: ['**/__tests__/**', '**/__mocks__/**'],
      rules: {
        'no-restricted-syntax': [
          'error',
          {
            selector:
              "Property[key.name=/^(fontSize|lineHeight|fontWeight)$/]",
            message:
              'Use a typography variant (<Text variant> / t.typography.x) — no raw font sizes in features.',
          },
          {
            selector:
              "Property[key.name='fontFamily'][value.name!='monoFamily']",
            message:
              'Use a typography variant — only monoFamily may be set directly.',
          },
        ],
      },
    },
    {
      files: ['**/__tests__/**', '**/__mocks__/**', 'jest.setup.ts', 'src/test/**'],
      env: { jest: true },
      rules: { 'boundaries/dependencies': 'off', 'no-restricted-imports': 'off' },
    },
  ],
};
