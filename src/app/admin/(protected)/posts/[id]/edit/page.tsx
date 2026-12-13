import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getAdminPost } from "@/lib/server/posts";
import { updatePostAction } from "../../../../actions";
import { ArticleEditor } from "../../article-editor";

export const metadata: Metadata = { title: "编辑文章" };

const notices = {
  draft: "草稿已保存。",
  published: "文章已发布。",
  saved: "修改已保存。",
  withdrawn: "文章已撤回为草稿。",
} as const;

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ id: rawId }, query] = await Promise.all([params, searchParams]);
  const id = /^\d+$/.test(rawId) ? Number(rawId) : Number.NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    notFound();
  }

  const post = await getAdminPost(id);
  if (!post) {
    notFound();
  }

  const notice = typeof query.notice === "string" && Object.hasOwn(notices, query.notice)
    ? notices[query.notice as keyof typeof notices]
    : undefined;
  const article = {
    title: post.title,
    summary: post.summary,
    bodyMarkdown: post.bodyMarkdown,
    status: post.status,
  };

  return (
    <>
      <header className="admin-page-header">
        <div className="admin-editor-heading">
          <h1>编辑文章</h1>
          <span className={"admin-status admin-status-" + post.status}>
            {post.status === "published" ? "已发布" : "草稿"}
          </span>
        </div>
        {post.status === "published" && (
          <Link className="button button-secondary" href={"/posts/" + post.slug}>查看文章</Link>
        )}
      </header>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      <ArticleEditor key={post.updatedAt} article={article} action={updatePostAction.bind(null, id)} />
    </>
  );
}
