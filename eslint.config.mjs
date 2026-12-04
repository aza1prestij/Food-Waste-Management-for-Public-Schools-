import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Layer rules from ARCHITECTURE.md §4. CI fails on a violation.
const layer = (files, patterns, message) => ({
  files,
  rules: {
    "no-restricted-imports": ["error", { patterns: patterns.map((group) => ({ group, message })) }],
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  layer(
    ["src/domain/**"],
    ["react", "react-dom", "next", "next/*", "zod", "drizzle-orm", "drizzle-orm/*", "@/db/*", "@/server/*", "@/schemas/*", "@/components/*", "@/app/*"],
    "src/domain is pure: it may import only from src/domain.",
  ),
  layer(
    ["src/schemas/**"],
    ["@/db/*", "@/server/*", "@/app/*", "@/components/*", "drizzle-orm", "drizzle-orm/*"],
    "src/schemas may import only zod and src/domain.",
  ),
  layer(
    ["src/db/**"],
    ["@/app/*", "@/components/*", "react", "next", "next/*"],
    "src/db must not import routes or React.",
  ),
  layer(
    ["src/app/**", "src/components/**"],
    ["@/db/*", "drizzle-orm", "drizzle-orm/*"],
    "Routes and components reach the database only through src/server.",
  ),
  {
    files: ["src/domain/**"],
    rules: { "@typescript-eslint/no-explicit-any": "error" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "mockups/**", "coverage/**"]),
]);

export default eslintConfig;
