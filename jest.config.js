module.exports = {
  preset: '@react-native/jest-preset',
  resolver: './jest.resolver.js',
  setupFiles: [
    './node_modules/react-native-gesture-handler/jestSetup.js',
    // components render without GestureHandlerRootView in isolated tests
    './node_modules/react-native-gesture-handler/jest-setup/disableRootViewCheck.js',
  ],
  setupFilesAfterEnv: ['./jest.setup.ts'],
  moduleNameMapper: {
    // RN preset resolves the "react-native" export condition, where msw/node is null.
    '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
    '^@app/(.*)$': '<rootDir>/src/app/$1',
    '^@features/(.*)$': '<rootDir>/src/features/$1',
    '^@ui$': '<rootDir>/src/ui',
    '^@ui/(.*)$': '<rootDir>/src/ui/$1',
    '^@theme$': '<rootDir>/src/theme',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@store$': '<rootDir>/src/store',
    '^@store/(.*)$': '<rootDir>/src/store/$1',
    '^@hooks/(.*)$': '<rootDir>/src/hooks/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@assets/(.*)$': '<rootDir>/src/assets/$1',
    '^@test/(.*)$': '<rootDir>/src/test/$1',
  },
  // msw v2 depends on a few ESM-only (.mjs) packages
  transform: { '^.+\\.mjs$': 'babel-jest' },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|@gorhom|@shopify|lucide-react-native|apisauce|@d11|redux-persist|msw|@mswjs|rettime|until-async|@open-draft|outvariant|strict-event-emitter|immer|redux|react-redux|@reduxjs|reselect|redux-thunk|nitro-core)/)',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/__mocks__/**',
    '!src/test/**',
    '!src/**/index.ts',
  ],
  coverageThreshold: {
    global: { branches: 70, functions: 75, lines: 80, statements: 80 },
  },
};
