import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "lib/api/**/*.gen.ts", // Ignore generated API files
    ],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off", // Allow any types
      "@typescript-eslint/no-unused-vars": "warn", // Downgrade to warning
      "react-hooks/exhaustive-deps": "warn", // Downgrade to warning
      "@typescript-eslint/ban-ts-comment": "off", // Allow ts-expect-error
    },
  },
];

export default eslintConfig;
