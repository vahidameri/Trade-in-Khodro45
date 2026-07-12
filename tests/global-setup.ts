import { execSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";

// Plain filesystem path, relative to the project root (where vitest runs from).
const TEST_DB_PATH = "./data/test.db";

export default function globalSetup() {
  if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);

  // Prisma resolves relative "file:" datasource URLs relative to prisma/schema.prisma,
  // not the cwd — this must match the DATABASE_URL used in vitest.config.ts.
  const env = { ...process.env, DATABASE_URL: "file:../data/test.db" };

  execSync("npx prisma migrate deploy", { env, stdio: "inherit" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });
}
