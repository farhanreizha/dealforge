import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const dbFile = process.env.E2E_DB_FILE ?? "e2e.db";
const dbPath = path.resolve(rootDir, dbFile);
const databaseUrl = `file:./${dbFile}`;

const sidecars = ["", "-journal", "-shm", "-wal"];
for (const suffix of sidecars) {
  fs.rmSync(`${dbPath}${suffix}`, { force: true });
}

const sharedEnv: NodeJS.ProcessEnv = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  AUTH_SECRET:
    process.env.AUTH_SECRET || "dealforge-e2e-secret-not-for-production",
  NEXT_PUBLIC_APP_URL:
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3005",
  NEXT_PUBLIC_DEMO_MODE: "true",
  YOUTUBE_API_KEY: "",
};

function runNodeScriptOrExit(args: string[], label: string) {
  console.log(`[e2e-setup] ${label}...`);
  const result = spawnSync(process.execPath, args, {
    cwd: rootDir,
    env: sharedEnv,
    stdio: "inherit",
  });

  if (result.error) {
    console.error(`[e2e-setup] Failed to spawn node:`, result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runNodeScriptOrExit(
  [path.resolve(rootDir, "node_modules/drizzle-kit/bin.cjs"), "push", "--force"],
  `Pushing Drizzle schema to ${databaseUrl}`
);
runNodeScriptOrExit(
  [
    path.resolve(rootDir, "node_modules/tsx/dist/cli.mjs"),
    "src/server/db/seed.ts",
  ],
  `Seeding demo data into ${databaseUrl}`
);

const buildIdPath = path.resolve(rootDir, ".next", "BUILD_ID");
if (!fs.existsSync(buildIdPath)) {
  runNodeScriptOrExit(
    [path.resolve(rootDir, "node_modules/next/dist/bin/next"), "build"],
    "Building Next.js app for E2E server"
  );
}
