import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    globalSetup: ["./tests/global-setup.ts"],
    env: {
      // Relative to prisma/schema.prisma, so this resolves to <project root>/data/test.db.
      DATABASE_URL: "file:../data/test.db",
      NEXTAUTH_SECRET: "test-secret-for-vitest-only",
    },
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
