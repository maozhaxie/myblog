import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import { getDatabasePath } from "./path";
import * as schema from "./schema";

function connect(path: string) {
  mkdirSync(dirname(path), { recursive: true });
  const sqlite = new Database(path, { timeout: 5_000 });
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

const connections = globalThis as typeof globalThis & {
  blogDatabase?: { path: string; db: ReturnType<typeof connect> };
};

export function getDb() {
  const path = getDatabasePath();
  if (connections.blogDatabase?.path !== path) {
    const previous = connections.blogDatabase;
    connections.blogDatabase = { path, db: connect(path) };
    previous?.db.$client.close();
  }
  return connections.blogDatabase.db;
}
