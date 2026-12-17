import type { Config } from 'jest'

const config: Config = {

  preset: 'jest-preset-angular',
  setupFilesAfterEnv: ['<rootDir>/src/setup-jest.ts'],
  moduleDirectories: ['node_modules', '<rootDir>'],
  testMatch: ['**/+(*.)+(test).+(ts)'],
  // Test environment for Angular components
  testEnvironment: 'jsdom',

  // Enable ES modules support
  extensionsToTreatAsEsm: ['.ts'],

  // Only look for .test.ts files

  // TypeScript transformation with ES modules support
  transform: {
    '^.+\\.ts$': ['jest-preset-angular', {
      tsconfig: '<rootDir>/tsconfig.jest.json', // RECOMENDADO: Usar un tsconfig separado para Jest
      useESM: true,
    }]
  },

  // Transform ES modules in node_modules
  transformIgnorePatterns: [`/node_modules/(?!.*\\.mjs$|['@angular', '@ngrx', 'three'])`],


  // Module name mapping for imports and assets
  moduleNameMapper: {
    // Path aliases
    '^@/(.*)$': '<rootDir>/src/$1',

    // Mock CSS/SCSS files
    '\\.(css|scss|sass)$': 'identity-obj-proxy',

    // Mock static assets
    '\\.(jpg|jpeg|png|gif|webp|svg|eot|otf|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$': 'jest-transform-stub'
  },

  // Coverage configuration
  collectCoverage: false, // Enable only when needed with --coverage flag
  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: ['text', 'lcov', 'html'],

  // Clear mocks between tests
  clearMocks: true,

  // Opcional: Si tus pruebas son lentas, puedes ajustar esto
  maxWorkers: 4, // O un número específico como 4

  // Configuración de Reportes
  reporters: [
    'default',
    [
      '@casualbot/jest-sonar-reporter',
      {
        relativePaths: true,
        outputName: 'test-report.xml',
      },
    ],
  ],
}

export default config
