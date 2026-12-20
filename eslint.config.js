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

// Regla local: fuera de las carpetas constants/, el nivel de módulo solo declara funciones.
const isFunction = (node) =>
  node?.type === 'ArrowFunctionExpression' ||
  node?.type === 'FunctionExpression';

const constantsInConstantsFolder = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Exige que las constantes de módulo vivan en una carpeta constants/.',
    },
    messages: {
      moveConstant:
        "Module-level constant '{{name}}' belongs in the layer's constants/ folder.",
    },
    schema: [],
  },
  create(context) {
    const check = (declaration) => {
      if (declaration?.type !== 'VariableDeclaration') {
        return;
      }
      for (const declarator of declaration.declarations) {
        if (!isFunction(declarator.init)) {
          context.report({
            node: declarator,
            messageId: 'moveConstant',
            data: { name: context.sourceCode.getText(declarator.id) },
          });
        }
      }
    };
    return {
      Program(program) {
        for (const statement of program.body) {
          check(
            statement.type === 'ExportNamedDeclaration'
              ? statement.declaration
              : statement,
          );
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

// Cada capa se importa por su alias (tsconfig.base.json, "paths").
const aliasOf = (layer) => `@${layer}`;

const layerPattern = (layer) => ({
  regex: `^${aliasOf(layer)}(/|$)`,
  message: `This layer cannot import from ${aliasOf(layer)}.`,
});

// Un paquete externo es cualquier import que no sea un alias de capa.
const packagePattern = {
  regex: `^(?!@(${LAYERS.join('|')})/)`,
  message: 'This layer cannot import external packages.',
};

// Los imports relativos están prohibidos salvo las hojas de estilo.
const relativePattern = {
  regex: '^\\.{1,2}/(?!.*\\.css$)',
  message:
    'Use the layer aliases (@domain/..., @shared/..., @tests/...) instead of relative paths.',
};

// El código de src/ nunca depende de los tests.
const testsPattern = {
  regex: '^@tests(/|$)',
  message: 'Source code cannot import from @tests.',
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
  const patterns = [
    relativePattern,
    testsPattern,
    ...forbidden.map(layerPattern),
  ];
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
    plugins: {
      local: {
        rules: {
          'no-comments': noComments,
          'constants-in-constants-folder': constantsInConstantsFolder,
        },
      },
    },
    rules: {
      'local/no-comments': 'error',
      'local/constants-in-constants-folder': 'error',
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: [-1, 0, 1, 2],
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
        },
      ],
    },
  },
  {
    // Las constantes, la raíz de composición y los diccionarios de i18n son datos.
    files: [
      'src/**/constants/**/*.ts',
      'src/main.ts',
      'src/presentation/i18n/es.ts',
      'src/presentation/i18n/en.ts',
    ],
    rules: {
      'local/constants-in-constants-folder': 'off',
      '@typescript-eslint/no-magic-numbers': 'off',
    },
  },
  ...layerConfigs,
  {
    files: ['src/main.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [relativePattern, testsPattern] },
      ],
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [relativePattern] }],
    },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  prettier,
);
