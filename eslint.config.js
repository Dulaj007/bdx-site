import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/", "node_modules/", "public/", "studio/", "playwright-report/", "test-results/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["*.js", "tools/**", "tests/**"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  { rules: { eqeqeq: "error", "no-var": "error", "prefer-const": "error", "no-console": ["error", { allow: ["error"] }] } },
  { files: ["tools/**"], rules: { "no-console": "off" } },
];
