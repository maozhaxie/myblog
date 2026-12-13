import { resolve } from "node:path";

export function getDatabasePath() {
  const path = process.env.DATABASE_PATH?.trim() || "data/blog.sqlite";
  return resolve(/* turbopackIgnore: true */ path);
}
