import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

export default [
    js.configs.recommended,
    {
        files: ["**/*.js"],
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: globals.node,
        },
        rules: {
            // express error handlers need all 4 args even if next isn't used
            "no-unused-vars": ["error", { argsIgnorePattern: "^(req|res|next)$" }],
            eqeqeq: "error",
            "prefer-const": "error",
        },
    },
    // turns off style rules that would fight with prettier
    prettier,
];
