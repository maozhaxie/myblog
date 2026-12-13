import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { ArticleDate } from "@/components/site/article-date";
import { AuthorProfile } from "@/components/site/author-profile";
import { listPublishedPosts } from "@/lib/server/posts";
import { siteConfig } from "../../../site.config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: siteConfig.name },
  description: siteConfig.description,
};

type HomePageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const { page: rawPage } = await searchParams;
  const requestedPage = typeof rawPage === "string" ? Number(rawPage) : 1;
  const { posts, page, totalPages, total } = await listPublishedPosts(
    Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  );

  return (
    <div className="site-index">
      <AuthorProfile />
      <section className="site-posts" aria-labelledby="posts-heading">
        <div className="site-posts__head">
          <h1 id="posts-heading">文章</h1>
          {total > 0 && <span className="site-posts__count">共 {total} 篇</span>}
        </div>
        {posts.length ? (
          <ol className="site-post-list">
            {posts.map((post) => (
              <li key={post.id}>
                <article className="site-post-item">
                  <div className="site-post-item__date"><ArticleDate value={post.publishedAt} /></div>
                  <div className="site-post-item__main">
                    <h2>
                      <Link href={`/posts/${encodeURIComponent(post.slug)}`} prefetch={false}>
                        {post.title}
                      </Link>
                    </h2>
                    {post.summary && <p>{post.summary}</p>}
                  </div>
                </article>
              </li>
            ))}
          </ol>
        ) : (
          <div className="site-empty">
            <div className="site-empty__mark" aria-hidden="true"><i /><i /><i /></div>
            <p>暂无文章</p>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} pathname="/" />
      </section>
    </div>
  );
}
