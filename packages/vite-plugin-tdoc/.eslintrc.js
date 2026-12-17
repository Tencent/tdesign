module.exports = {
  root: true,
  extends: ['./../../.eslintrc.js'],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  env: {
    node: true,
    browser: false,
    es2021: true,
  },
  rules: {
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    // Inherited from the upstream plugin source; altering the regexes changes behavior.
    'no-useless-escape': 'off',
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
  },
};
