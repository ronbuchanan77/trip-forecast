// The preset is installed inside the expo package, so resolve it from there.
const expoPreset = require.resolve('babel-preset-expo', {
  paths: [require.resolve('expo/package.json')],
});

module.exports = {
  testTimeout: 20000, // the first screen test also compiles the app when the cache is empty
  projects: [
    {
      // Trip rules and storage: plain Node, so these stay fast.
      displayName: 'logic',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/{itinerary,storage,forecast,typical}/**/*.test.ts'],
      transform: { '\\.tsx?$': ['babel-jest', { presets: [expoPreset] }] },
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
    },
    {
      displayName: 'screens',
      preset: 'jest-expo',
      setupFiles: ['<rootDir>/src/testing/setupScreens.js'],
      testMatch: ['<rootDir>/src/screens/**/*.test.tsx'],
    },
  ],
};
