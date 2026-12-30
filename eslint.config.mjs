import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

// The same checks the Obsidian community directory scanner runs, so `npm run lint` shows what the
// plugin's scorecard will say before a release.
export default defineConfig([
  globalIgnores(["node_modules", "dist", "main.js", "version-bump.mjs"]),
  ...obsidianmd.configs.recommended,
  {
    // `ui/sentence-case` is off in the recommended config and on in the directory scanner.
    rules: {
      "obsidianmd/ui/sentence-case": ["warn", { enforceCamelCaseLower: true }],
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["eslint.config.*", "rollup.config.*"],
        },
      },
    },
  },
]);
