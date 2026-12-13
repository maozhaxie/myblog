import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArticleDate } from "@/components/site/article-date";
import { ViewTracker } from "@/components/site/view-tracker";
import { Markdown } from "@/lib/markdown/markdown";
import { getPublishedPost } from "@/lib/server/posts";

export const dynamic = "force-dynamic";

const findPost = cache(getPublishedPost);

type PostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await findPost(slug);

  if (!post) return { title: "文章未找到", robots: { index: false } };

  return {
    title: post.title,
    description: post.summary,
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await findPost(slug);

  if (!post) notFound();

  return (
    <article className="site-reading">
      <header className="site-article-header">
        <h1>{post.title}</h1>
        <div className="site-article-meta">
          <p>发布于 <ArticleDate value={post.publishedAt} /></p>
          <Link href="/" prefetch={false} className="site-text-link">返回首页</Link>
        </div>
      </header>
      <Markdown source={post.bodyMarkdown} />
      <ViewTracker slug={post.slug} />
    </article>
  );
}
