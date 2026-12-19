import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Regla local: src/ no admite ningún comentario, incluidas las directivas eslint-*.
const noComments = {
  meta: {
    type: 'problem',
    docs: { description: 'Prohíbe cualquier comentario en el código fuente.' },
    messages: { noComments: 'Comments are not allowed in src/.' },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          context.report({ loc: comment.loc, messageId: 'noComments' });
        }
      },
    };
  },
};

const LAYERS = [
  'domain',
  'shared',
  'application',
  'infrastructure',
  'presentation',
];

// Un import relativo que atraviesa la carpeta de otra capa, p. ej. '../../infrastructure/...'.
const layerPattern = (layer) => ({
  regex: `(^|/)${layer}(/|$)`,
  message: `This layer cannot import from ${layer}/.`,
});

const packagePattern = {
  regex: '^(?!\\.)',
  message: 'This layer cannot import external packages.',
};

// Capas permitidas por capa (CLAUDE.md, "Dirección de dependencias").
const layerRules = [
  { layer: 'domain', allowed: [], allowPackages: false },
  { layer: 'shared', allowed: ['domain'], allowPackages: false },
  { layer: 'application', allowed: ['domain', 'shared'], allowPackages: false },
  {
    layer: 'infrastructure',
    allowed: ['domain', 'shared'],
    allowPackages: true,
  },
  {
    layer: 'presentation',
    allowed: ['application', 'domain', 'shared'],
    allowPackages: false,
  },
];

const layerConfigs = layerRules.map(({ layer, allowed, allowPackages }) => {
  const forbidden = LAYERS.filter(
    (other) => other !== layer && !allowed.includes(other),
  );
  const patterns = forbidden.map(layerPattern);
  if (!allowPackages) {
    patterns.push(packagePattern);
  }
  return {
    files: [`src/${layer}/**/*.ts`],
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  };
});

export default defineConfig(
  globalIgnores(['dist/', 'coverage/', 'node_modules/', 'plan/']),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        project: [
          './tsconfig.app.json',
          './tsconfig.test.json',
          './tsconfig.node.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/**/*.ts'],
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
    plugins: { local: { rules: { 'no-comments': noComments } } },
    rules: { 'local/no-comments': 'error' },
  },
  ...layerConfigs,
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  prettier,
);
