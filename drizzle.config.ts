import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

import { getDatabasePath } from "./src/lib/server/db/path";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const path = getDatabasePath();
mkdirSync(dirname(path), { recursive: true });

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/lib/server/db/schema.ts",
  out: "./migrations",
  dbCredentials: { url: path },
});
