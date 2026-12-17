
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';
import sonarjs from 'eslint-plugin-sonarjs';
import unicorn from 'eslint-plugin-unicorn';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

const files = [
    'src/**/*.ts',
    'test/**/*.ts',
    'e2e/**/*.ts',
];

/** @type {import('eslint').Linter.Config[]} */
export default [
    {
        ignores: [
            'dist/**',
            'temp/**',
            'test-results/**',
            'coverage/**',
            'node_modules/**',
            'fuzz/build/**',
            'webpack.config.js',
            'eslint.config.mjs',
        ],
    },

    eslint.configs.recommended,

    {
        files: ['example/js/**/*.js'],

        languageOptions: {
            sourceType: 'script',
        },
    },

    ...[
        ...tseslint.configs.strictTypeChecked,
        ...tseslint.configs.stylisticTypeChecked,
    ].map((config) => ({
        ...config,
        files,
    })),

    {
        files,

        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },

        plugins: {
            '@stylistic': stylistic,
            sonarjs,
            unicorn,
            'simple-import-sort': simpleImportSort,
        },

        rules: {
            // Formatting

            '@stylistic/indent': ['error', 4],
            '@stylistic/quotes': ['error', 'single', {
                avoidEscape: true,
            }],
            '@stylistic/semi': ['error', 'never'],
            '@stylistic/no-extra-semi': 'error',
            '@stylistic/eol-last': ['error', 'never'],
            '@stylistic/no-multiple-empty-lines': ['error', {
                max: 1,
                maxBOF: 0,
                maxEOF: 0,
            }],
            '@stylistic/no-trailing-spaces': 'error',
            '@stylistic/comma-dangle': ['error', 'always-multiline'],
            '@stylistic/brace-style': ['error', '1tbs'],
            '@stylistic/object-curly-spacing': ['error', 'always'],
            '@stylistic/keyword-spacing': 'error',
            '@stylistic/space-infix-ops': 'error',
            '@stylistic/max-len': ['warn', {
                code: 115,
                ignoreUrls: true,
                ignoreStrings: true,
            }],
            '@stylistic/arrow-parens': ['error', 'as-needed'],
            '@stylistic/arrow-spacing': 'error',
            '@stylistic/space-before-function-paren': ['error', {
                anonymous: 'always',
                named: 'never',
                asyncArrow: 'always',
            }],
            '@stylistic/comma-spacing': ['error', {
                before: false,
                after: true,
            }],
            '@stylistic/space-before-blocks': 'error',
            '@stylistic/padding-line-between-statements': [
                'error',
                {
                    blankLine: 'always',
                    prev: '*',
                    next: 'return',
                },
            ],
            '@stylistic/type-annotation-spacing': 'error',
            '@stylistic/member-delimiter-style': ['error', {
                multiline: {
                    delimiter: 'none',
                    requireLast: false,
                },
                singleline: {
                    delimiter: 'semi',
                    requireLast: false,
                },
            }],

            // Readability and maintainability

            'curly': ['error', 'all'],
            'eqeqeq': ['error', 'always'],
            'no-else-return': 'error',
            'no-nested-ternary': 'error',
            'no-unneeded-ternary': 'error',
            'no-useless-return': 'error',
            'no-lonely-if': 'error',
            'prefer-const': 'error',
            'no-var': 'error',
            'object-shorthand': 'error',

            // Complexity

            'complexity': ['warn', 10],
            'max-depth': ['warn', 3],
            'max-params': ['warn', 4],
            'max-statements': ['warn', 20],
            'max-lines': ['warn', {
                max: 300,
                skipBlankLines: true,
                skipComments: true,
            }],
            'max-lines-per-function': ['warn', {
                max: 60,
                skipBlankLines: true,
                skipComments: true,
            }],

            // TypeScript safety

            'no-undef': 'off',
            'no-unused-vars': 'off',

            '@typescript-eslint/no-unused-vars': ['error', {
                argsIgnorePattern: '^_',
            }],
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/no-non-null-assertion': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@typescript-eslint/no-unsafe-member-access': 'error',
            '@typescript-eslint/no-unsafe-return': 'error',
            '@typescript-eslint/no-unsafe-call': 'error',
            '@typescript-eslint/no-unsafe-assignment': 'error',
            '@typescript-eslint/no-unsafe-argument': 'error',
            '@typescript-eslint/no-unnecessary-condition': 'error',
            '@typescript-eslint/no-unnecessary-type-assertion': 'error',
            '@typescript-eslint/no-unnecessary-type-arguments': 'error',
            '@typescript-eslint/switch-exhaustiveness-check': 'error',
            '@typescript-eslint/prefer-nullish-coalescing': 'error',
            '@typescript-eslint/prefer-optional-chain': 'error',
            '@typescript-eslint/prefer-readonly': 'warn',
            '@typescript-eslint/explicit-function-return-type': 'off',
            '@typescript-eslint/explicit-module-boundary-types': 'off',
            '@typescript-eslint/consistent-type-imports': 'error',
            '@typescript-eslint/unbound-method': ['error', {
                ignoreStatic: true,
            }],

            // Naming conventions

            '@typescript-eslint/naming-convention': [
                'warn',
                {
                    selector: 'typeLike',
                    format: ['PascalCase'],
                },
                {
                    selector: 'interface',
                    format: ['PascalCase'],
                    custom: {
                        regex: '^I[A-Z]',
                        match: false,
                    },
                },
                {
                    selector: 'variable',
                    format: [
                        'camelCase',
                        'UPPER_CASE',
                        'PascalCase',
                    ],
                    leadingUnderscore: 'allow',
                },
                {
                    selector: 'variable',
                    types: ['boolean'],
                    format: ['PascalCase'],
                    prefix: [
                        'is',
                        'should',
                        'has',
                        'can',
                        'did',
                        'will',
                    ],
                },
            ],

            // SonarJS — code smells

            'sonarjs/cognitive-complexity': ['warn', 10],
            'sonarjs/no-identical-functions': 'error',
            'sonarjs/no-duplicated-branches': 'error',
            'sonarjs/no-identical-conditions': 'error',
            'sonarjs/no-identical-expressions': 'error',
            'sonarjs/no-redundant-boolean': 'error',
            'sonarjs/no-collapsible-if': 'error',
            'sonarjs/no-collection-size-mischeck': 'error',
            'sonarjs/no-duplicate-string': 'warn',

            // Unicorn — modern JavaScript practices

            'unicorn/prefer-node-protocol': 'error',
            'unicorn/prefer-number-properties': 'error',
            'unicorn/prefer-array-find': 'error',
            'unicorn/prefer-array-some': 'error',
            'unicorn/prefer-array-flat-map': 'error',
            'unicorn/prefer-includes': 'error',
            'unicorn/prefer-set-has': 'warn',
            'unicorn/no-useless-undefined': 'error',
            'unicorn/no-useless-spread': 'error',
            'unicorn/no-negated-condition': 'warn',

            // Imports and exports

            'simple-import-sort/imports': 'error',
            'simple-import-sort/exports': 'error',
        },
    },

    // Unit and E2E tests

    {
        files: [
            'test/**/*.ts',
            'e2e/**/*.ts',
        ],

        rules: {
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-unsafe-member-access': 'off',
            '@typescript-eslint/no-unsafe-assignment': 'off',
            '@typescript-eslint/no-unsafe-call': 'off',
            '@typescript-eslint/no-unsafe-return': 'off',
            '@typescript-eslint/no-unsafe-argument': 'off',
            '@typescript-eslint/unbound-method': 'off',
            '@typescript-eslint/explicit-module-boundary-types': 'off',
            '@typescript-eslint/no-non-null-assertion': 'warn',

            'max-lines': 'off',
            'max-lines-per-function': 'off',
            'max-statements': 'off',

            'sonarjs/no-duplicate-string': 'off',
        },
    },
];
