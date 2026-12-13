import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export type PostStatus = "draft" | "published";

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    slug: text("slug").notNull().unique(),
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    publishedAt: integer("published_at"),
  },
  (table) => [
    index("posts_publication_order").on(table.status, table.publishedAt, table.id),
    index("posts_management_order").on(table.updatedAt, table.id),
    check("posts_status_check", sql`${table.status} in ('draft', 'published')`),
    check("posts_view_count_check", sql`${table.viewCount} >= 0`),
    check("posts_title_length_check", sql`length(${table.title}) between 1 and 200`),
    check("posts_summary_length_check", sql`length(${table.summary}) <= 500`),
    check(
      "posts_publication_time_check",
      sql`${table.status} = 'draft' or ${table.publishedAt} is not null`,
    ),
  ],
);

export const admins = sqliteTable(
  "admins",
  {
    id: integer("id").primaryKey(),
    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
  },
  (table) => [check("admins_single_account", sql`${table.id} = 1`)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey().notNull(),
    adminId: integer("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [index("sessions_expiration").on(table.expiresAt)],
);

export const loginFailures = sqliteTable(
  "login_failures",
  {
    id: integer("id").primaryKey(),
    sourceIp: text("source_ip").notNull(),
    failedAt: integer("failed_at").notNull(),
  },
  (table) => [index("login_failures_by_ip").on(table.sourceIp, table.failedAt)],
);

export const retiredSlugs = sqliteTable("retired_slugs", {
  slug: text("slug").primaryKey().notNull(),
});
