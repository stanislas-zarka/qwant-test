export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, diagnostics: true }],
  },
  extensionsToTreatAsEsm: ['.ts'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  moduleNameMapper: {
    '^\.{1,2}/src/(.*)\.js$': '<rootDir>/src/$1.ts',
  },
  collectCoverage: true,
  coverageProvider: 'v8',
  transformIgnorePatterns: [],
  verbose: true,
};
