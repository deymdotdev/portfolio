import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// Text with at least one letter. Punctuation such as "·" passes.
const hasLetter = String.raw`/\p{L}/u`;
const wordsMessage =
  "Visitor-facing words belong in src/content/ (ADR-0001). Import them from there.";

export default defineConfig([
  globalIgnores([
    "dist",
    "test-dist",
    "playwright-report",
    "test-results",
    "screenshots",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat["recommended-latest"],
    ],
  },
  {
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        // <p>Email me</p>
        { selector: `JSXText[value=${hasLetter}]`, message: wordsMessage },
        // <p>{"Email me"}</p>
        {
          selector: `:matches(JSXElement, JSXFragment) > JSXExpressionContainer > Literal[value=${hasLetter}]`,
          message: wordsMessage,
        },
        // <p>{`Email ${name}`}</p>
        {
          selector: `:matches(JSXElement, JSXFragment) > JSXExpressionContainer > TemplateLiteral > TemplateElement[value.raw=${hasLetter}]`,
          message: wordsMessage,
        },
        // <img alt="Portrait" />, <button aria-label="Close" />
        {
          selector: `JSXAttribute[name.name=/^(alt|title|placeholder|aria-label)$/] Literal[value=${hasLetter}]`,
          message: wordsMessage,
        },
        {
          selector: `JSXAttribute[name.name=/^(alt|title|placeholder|aria-label)$/] TemplateElement[value.raw=${hasLetter}]`,
          message: wordsMessage,
        },
      ],
    },
  },
]);
