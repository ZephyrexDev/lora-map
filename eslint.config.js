import pluginVue from "eslint-plugin-vue";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import vueParser from "vue-eslint-parser";

/** Shared rules applied to both .ts and .vue files. */
const sharedRules = {
  // ── TypeScript ──────────────────────────────────────────────────────
  "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
  "@typescript-eslint/no-explicit-any": "warn",
  "@typescript-eslint/consistent-type-imports": ["warn", { prefer: "type-imports" }],
  "@typescript-eslint/no-non-null-assertion": "warn",
  "@typescript-eslint/no-shadow": "warn",
  "@typescript-eslint/no-floating-promises": "warn",
  "@typescript-eslint/require-await": "warn",
  "@typescript-eslint/no-misused-promises": "warn",
  "@typescript-eslint/no-unnecessary-type-assertion": "warn",
  "@typescript-eslint/no-unnecessary-condition": "warn",
  "@typescript-eslint/prefer-nullish-coalescing": "warn",
  "@typescript-eslint/prefer-optional-chain": "warn",
  "@typescript-eslint/array-type": ["warn", { default: "array" }],
  "@typescript-eslint/consistent-type-definitions": ["warn", "interface"],
  "@typescript-eslint/prefer-as-const": "warn",
  "@typescript-eslint/prefer-for-of": "warn",
  "@typescript-eslint/prefer-includes": "warn",
  "@typescript-eslint/prefer-string-starts-ends-with": "warn",
  "@typescript-eslint/switch-exhaustiveness-check": "warn",

  // ── Core JS ─────────────────────────────────────────────────────────
  "no-var": "warn",
  "prefer-const": "warn",
  "prefer-template": "warn",
  "no-console": ["warn", { allow: ["warn", "error"] }],
  "no-debugger": "warn",
  "no-alert": "warn",
  "no-await-in-loop": "warn",
  eqeqeq: ["warn", "always"],
  curly: ["warn", "multi-line"],
  "no-throw-literal": "warn",
  "no-implicit-coercion": "warn",
  "no-param-reassign": ["warn", { props: false }],
  "no-nested-ternary": "warn",
  "no-return-assign": "warn",
  "no-self-compare": "warn",
  "no-useless-concat": "warn",
  "no-unneeded-ternary": "warn",
  "no-useless-return": "warn",
  "no-else-return": "warn",
  "no-lonely-if": "warn",
  "no-sequences": "warn",
  "object-shorthand": "warn",
  "prefer-arrow-callback": "warn",
  "prefer-destructuring": ["warn", { object: true, array: false }],
  "prefer-rest-params": "warn",
  "prefer-spread": "warn",
};

/** Type-aware parser options shared between .ts and .vue configs. */
const typeAwareParserOptions = {
  ecmaVersion: "latest",
  sourceType: "module",
  project: "./tsconfig.app.json",
};

export default [
  {
    ignores: ["dist/", "app/ui/", "node_modules/", ".venv/"],
  },
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      parser: tsParser,
      parserOptions: typeAwareParserOptions,
    },
    plugins: {
      "@typescript-eslint": tseslint,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...sharedRules,
    },
  },
  {
    files: ["src/**/*.vue"],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tsParser,
        ...typeAwareParserOptions,
        extraFileExtensions: [".vue"],
      },
    },
    plugins: {
      vue: pluginVue,
      "@typescript-eslint": tseslint,
    },
    rules: {
      ...pluginVue.configs["vue3-recommended"].rules,
      ...sharedRules,

      // ── Vue-specific ──────────────────────────────────────────────────
      "vue/no-unused-refs": "warn",
      "vue/no-useless-v-bind": "warn",
      "vue/no-v-html": "warn",
      "vue/prefer-true-attribute-shorthand": "warn",
      "vue/component-name-in-template-casing": ["warn", "PascalCase"],
      "vue/define-macros-order": ["warn", { order: ["defineProps", "defineEmits"] }],
      "vue/no-template-shadow": "warn",
      "vue/block-order": ["warn", { order: ["template", "script", "style"] }],
      "vue/eqeqeq": ["warn", "always"],
      "vue/html-button-has-type": "warn",
      "vue/no-lone-template": "warn",
      "vue/no-required-prop-with-default": "warn",
      "vue/v-on-handler-style": ["warn", "inline-function"],
    },
  },
];
