import { closeSync, mkdirSync, openSync, unlinkSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { loadEnvConfig } from "@next/env";
import Database from "better-sqlite3";

import { getDatabasePath } from "../src/lib/server/db/path";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

async function main() {
  const source = getDatabasePath();
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const destination = process.argv[2]
    ? resolve(process.argv[2])
    : join(dirname(source), "backups", `blog-${timestamp}.sqlite`);

  const database = new Database(source, { readonly: true, fileMustExist: true, timeout: 5_000 });
  try {
    mkdirSync(dirname(destination), { recursive: true });
    closeSync(openSync(destination, "wx", 0o600));
    try {
      await database.backup(destination);
    } catch (error) {
      unlinkSync(destination);
      throw error;
    }
  } finally {
    database.close();
  }

  console.log(`数据库已备份至 ${destination}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`备份失败。${message}`);
  process.exitCode = 1;
});
