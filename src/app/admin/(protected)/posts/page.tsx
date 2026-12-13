import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { listAdminPosts } from "@/lib/server/posts";
import { DeletePostButton } from "./delete-form";

export const metadata: Metadata = { title: "文章管理" };

const statuses = [
  { name: "全部", value: undefined, href: "/admin/posts" },
  { name: "已发布", value: "published", href: "/admin/posts?status=published" },
  { name: "草稿", value: "draft", href: "/admin/posts?status=draft" },
] as const;
const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const numberFormat = new Intl.NumberFormat("zh-CN");

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; page?: string | string[] }>;
}) {
  const search = await searchParams;
  const status = search.status === "draft" || search.status === "published" ? search.status : undefined;
  const requestedPage = typeof search.page === "string" && /^\d+$/.test(search.page) ? Number(search.page) : 1;
  const result = await listAdminPosts(Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1, status);

  return (
    <>
      <header className="admin-page-header">
        <h1>文章管理</h1>
        <Link className="button button-primary" href="/admin/posts/new">
          <span aria-hidden="true">＋</span> 新建文章
        </Link>
      </header>
      <nav className="admin-filters" aria-label="按文章状态筛选">
        {statuses.map((filter) => (
          <Link
            key={filter.href}
            href={filter.href}
            data-status={filter.value ?? "all"}
            aria-current={status === filter.value ? "page" : undefined}
          >
            {filter.name}
          </Link>
        ))}
      </nav>
      {result.posts.length ? (
        <>
          <div className="admin-table-container">
            <table className="admin-table" role="table" aria-label="文章列表">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col">标题</th>
                  <th role="columnheader" scope="col">状态</th>
                  <th role="columnheader" scope="col">浏览量</th>
                  <th role="columnheader" scope="col">更新时间</th>
                  <th role="columnheader" scope="col">操作</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {result.posts.map((post) => (
                  <tr key={post.id} role="row">
                    <td className="admin-table-title" role="cell">
                      <Link href={"/admin/posts/" + post.id + "/edit"}>{post.title}</Link>
                    </td>
                    <td className="admin-table-status" role="cell">
                      <span className={"admin-status admin-status-" + post.status}>
                        {post.status === "published" ? "已发布" : "草稿"}
                      </span>
                    </td>
                    <td className="admin-table-views" role="cell">
                      <span className="admin-table-mobile-label" aria-hidden="true">浏览量 </span>
                      {numberFormat.format(post.viewCount)}
                    </td>
                    <td className="admin-table-date" role="cell">
                      <span className="admin-table-mobile-label" aria-hidden="true">更新于 </span>
                      <time dateTime={new Date(post.updatedAt).toISOString()}>{dateFormat.format(post.updatedAt)}</time>
                    </td>
                    <td className="admin-table-controls" role="cell">
                      <div className="admin-table-actions">
                        <Link className="admin-action-link" href={"/admin/posts/" + post.id + "/edit"} aria-label={"编辑「" + post.title + "」"}>编辑</Link>
                        <DeletePostButton id={post.id} title={post.title} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-list-pagination">
            <span>共 {numberFormat.format(result.total)} 篇</span>
            <Pagination page={result.page} totalPages={result.totalPages} pathname="/admin/posts" query={{ status }} />
          </div>
        </>
      ) : (
        <section className="admin-empty" aria-labelledby="admin-empty-heading">
          <h2 id="admin-empty-heading">{status === "draft" ? "暂无草稿" : status === "published" ? "暂无已发布文章" : "暂无文章"}</h2>
          {status ? (
            <Link href="/admin/posts" className="button button-secondary">查看全部文章</Link>
          ) : (
            <Link href="/admin/posts/new" className="button button-primary">写第一篇文章</Link>
          )}
        </section>
      )}
    </>
  );
}
