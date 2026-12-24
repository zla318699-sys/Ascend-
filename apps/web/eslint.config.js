import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'node_modules', 'src/api/schema.d.ts', 'src/ade/tokens.ts', 'src/three/*.engine.js', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.serviceworker } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      // Physical directions break right-to-left layouts.
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/(^|[\\s:])-?(m[lr]|p[lr]|left|right|border-[lr]|rounded-[lr])-(\\d|\\[|\\(|auto|px)|(^|[\\s:])text-(left|right)(\\s|$)/]",
          message: 'Use logical utilities (ms-, me-, ps-, pe-, start-, end-, text-start) so Arabic and English both work.',
        },
      ],
    },
  },
  { files: ['e2e/**', '*.config.*', 'scripts/**', 'public/**'], languageOptions: { globals: globals.node }, rules: { 'no-restricted-syntax': 'off' } },
  { files: ['**/*.test.*'], rules: { 'no-restricted-syntax': 'off' } },
);
