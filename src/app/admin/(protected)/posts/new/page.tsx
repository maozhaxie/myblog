import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { createPostAction } from "../../../actions";
import { ArticleEditor } from "../article-editor";

export const metadata: Metadata = { title: "新建文章" };

export default async function NewPostPage() {
  await requireAdmin();

  return (
    <>
      <header className="admin-page-header"><h1>新建文章</h1></header>
      <ArticleEditor action={createPostAction} />
    </>
  );
}
