import "server-only";

import { and, count, desc, eq, sql } from "drizzle-orm";
import { pinyin } from "pinyin-pro";

import { requireAdmin } from "./auth";
import { getDb } from "./db";
import { posts, retiredSlugs, type PostStatus } from "./db/schema";

const pageSize = 10;

export type PostInput = {
  title: string;
  summary: string;
  bodyMarkdown: string;
  status: PostStatus;
};

type PostFieldErrors = Partial<Record<"title" | "summary" | "bodyMarkdown", string>>;

export class PostValidationError extends Error {
  constructor(public readonly fieldErrors: PostFieldErrors) {
    super("请检查文章内容。");
    this.name = "PostValidationError";
  }
}

function validatedPost(input: PostInput): PostInput {
  const title = input.title.trim();
  const summary = input.summary.trim();
  const errors: PostFieldErrors = {};

  if (!title) errors.title = "请输入标题。";
  else if ([...title].length > 200) errors.title = "标题不能超过 200 字。";
  if ([...summary].length > 500) errors.summary = "摘要不能超过 500 字。";
  else if (input.status === "published" && !summary) errors.summary = "发布时需要填写摘要。";
  if (input.status === "published" && !input.bodyMarkdown.trim()) {
    errors.bodyMarkdown = "发布时需要填写正文。";
  }

  if (Object.keys(errors).length) throw new PostValidationError(errors);
  return { title, summary, bodyMarkdown: input.bodyMarkdown, status: input.status };
}

function baseSlug(title: string) {
  const words = pinyin(title, { toneType: "none", type: "array", nonZh: "consecutive" });
  const slug = words.join("-")
    .replace(/ü/g, "v")
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "post";
}

function pagination(requestedPage: number, total: number) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(totalPages, Math.max(1, requestedPage))
    : 1;
  return { page, totalPages, total };
}

export function listPublishedPosts(requestedPage: number) {
  const published = eq(posts.status, "published");
  return getDb().transaction((tx) => {
    const total = tx.select({ value: count() }).from(posts).where(published).get()?.value ?? 0;
    const paging = pagination(requestedPage, total);
    const rows = tx
      .select({
        id: posts.id,
        slug: posts.slug,
        title: posts.title,
        summary: posts.summary,
        publishedAt: posts.publishedAt,
      })
      .from(posts)
      .where(published)
      .orderBy(desc(posts.publishedAt), desc(posts.id))
      .limit(pageSize)
      .offset((paging.page - 1) * pageSize)
      .all();
    return { ...paging, posts: rows };
  });
}

export function getPublishedPost(slug: string) {
  return getDb()
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
    .get() ?? null;
}

export function recordPostView(slug: string) {
  const result = getDb()
    .update(posts)
    .set({ viewCount: sql`${posts.viewCount} + 1` })
    .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
    .run();

  return result.changes > 0;
}

export async function listAdminPosts(requestedPage: number, status?: PostStatus) {
  await requireAdmin();
  const filter = status ? eq(posts.status, status) : undefined;
  return getDb().transaction((tx) => {
    const total = tx.select({ value: count() }).from(posts).where(filter).get()?.value ?? 0;
    const paging = pagination(requestedPage, total);
    const rows = tx
      .select({
        id: posts.id,
        slug: posts.slug,
        title: posts.title,
        status: posts.status,
        viewCount: posts.viewCount,
        updatedAt: posts.updatedAt,
      })
      .from(posts)
      .where(filter)
      .orderBy(desc(posts.updatedAt), desc(posts.id))
      .limit(pageSize)
      .offset((paging.page - 1) * pageSize)
      .all();
    return { ...paging, posts: rows };
  });
}

export async function getAdminPost(id: number) {
  await requireAdmin();
  return getDb().select().from(posts).where(eq(posts.id, id)).get() ?? null;
}

export async function getPostStats() {
  await requireAdmin();
  const counts = getDb()
    .select({
      total: count(),
      published: count(sql`case when ${posts.status} = 'published' then 1 end`),
      views: sql<number>`coalesce(sum(${posts.viewCount}), 0)`,
    })
    .from(posts)
    .get()!;
  return { ...counts, drafts: counts.total - counts.published };
}

export async function createPost(input: PostInput) {
  await requireAdmin();
  const values = validatedPost(input);
  const base = baseSlug(values.title);
  const now = Date.now();
  return getDb().transaction((tx) => {
    const isTaken = (slug: string) =>
      tx.select({ id: posts.id }).from(posts).where(eq(posts.slug, slug)).get() ||
      tx.select().from(retiredSlugs).where(eq(retiredSlugs.slug, slug)).get();

    let slug = base;
    for (let suffix = 2; isTaken(slug); suffix += 1) {
      slug = `${base}-${suffix}`;
    }

    return tx.insert(posts)
      .values({
        ...values,
        slug,
        createdAt: now,
        updatedAt: now,
        publishedAt: values.status === "published" ? now : null,
      })
      .returning({ id: posts.id })
      .get().id;
  }, { behavior: "immediate" });
}

export async function updatePost(id: number, input: PostInput) {
  await requireAdmin();
  const values = validatedPost(input);
  const now = Date.now();
  const result = getDb()
    .update(posts)
    .set({
      ...values,
      updatedAt: now,
      publishedAt: values.status === "published"
        ? sql`case when ${posts.status} = 'draft' then ${now} else ${posts.publishedAt} end`
        : sql`${posts.publishedAt}`,
    })
    .where(eq(posts.id, id))
    .run();
  return result.changes > 0;
}

export async function deletePost(id: number) {
  await requireAdmin();
  return getDb().transaction((tx) => {
    const post = tx.delete(posts).where(eq(posts.id, id)).returning({ slug: posts.slug }).get();
    if (!post) return false;
    tx.insert(retiredSlugs).values({ slug: post.slug }).onConflictDoNothing().run();
    return true;
  }, { behavior: "immediate" });
}
