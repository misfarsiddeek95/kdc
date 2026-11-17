import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: ['.next/**', 'node_modules/**', 'src/dc/gen/**', 'next-env.d.ts', 'design/**', 'coverage/**', 'playwright-report/**'] },
  {
    files: ['src/dc/**/*.tsx'],
    rules: { '@next/next/no-img-element': 'off', 'react/jsx-pascal-case': 'off' },
  },
];
export default config;
