import { execSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";

const TEST_DB_PATH = "./data/test.db";

export default function globalSetup() {
  if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);

  const env = { ...process.env, DATABASE_URL: `file:${TEST_DB_PATH}` };

  execSync("npx prisma migrate deploy", { env, stdio: "inherit" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });
}
