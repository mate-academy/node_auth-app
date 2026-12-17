module.exports = {
  extends: '@mate-academy/eslint-config',
  env: {
    node: true,
  },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  plugins: ['import'],
  rules: {
    'no-proto': 0,
    'no-unused-vars': 'error',
    'import/no-unresolved': [
      'error',
      {
        caseSensitive: true,
        caseSensitiveStrict: true,
      },
    ],
    'import/extensions': ['error', 'ignorePackages'],
    'no-console': ['error', { allow: ['warn', 'error'] }],
  },
};
