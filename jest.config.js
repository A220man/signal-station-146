module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  roots: ['<rootDir>/packages'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  testMatch: [
    '<rootDir>/packages/core/tests/**/*.test.ts',
  ],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      'isolatedModules': true,
      'tsconfig': 'tsconfig.json'
    }],
  },
  transformIgnorePatterns: ['node_modules'],
};
