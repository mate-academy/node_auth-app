module.exports = {
  extends: '@mate-academy/eslint-config',
  env: {
    browser: true,
    jest: true,
  },
  rules: {
    'no-proto': 0,
  },
  plugins: ['jest'],
};
