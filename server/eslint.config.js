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

            // [GenAI Use] Prompt: "Role: ESLint flat-config expert. Context: Express server where error-handling middleware declares (err, req, res, next) but often doesn't use next. Task: configure no-unused-vars so unused req/res/next function args don't fail lint. Criteria: ESLint flat config format."
            // [GenAI Use] LLM Response Start
            "no-unused-vars": ["error", { argsIgnorePattern: "^(req|res|next)$" }],
            // [GenAI Use] LLM Response End
            // [GenAI Use] Reflection: Lint flagged Express error handlers that declared next without using it. I checked argsIgnorePattern in the ESLint options docs to confirm the regex applies only to arguments, not variables, then kept it since it matches our Express route/controller signatures. I added eqeqeq and prefer-const myself.
            eqeqeq: "error",
            "prefer-const": "error",
        },
    },
    // turns off style rules that would fight with prettier
    prettier,
];
