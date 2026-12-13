import Link from "next/link";
import { getPostStats } from "@/lib/server/posts";

const numberFormat = new Intl.NumberFormat("zh-CN");

export default async function DashboardPage() {
  const stats = await getPostStats();
  const items = [
    { label: "文章总数", value: stats.total },
    { label: "已发布", value: stats.published },
    { label: "草稿", value: stats.drafts },
    { label: "总浏览量", value: stats.views },
  ];

  return (
    <>
      <header className="admin-page-header">
        <h1>仪表盘</h1>
        <div className="admin-page-actions">
          <Link className="button button-secondary" href="/admin/posts">管理文章</Link>
          <Link className="button button-primary" href="/admin/posts/new">
            <span aria-hidden="true">＋</span> 新建文章
          </Link>
        </div>
      </header>
      <dl className="admin-stats">
        {items.map((item) => (
          <div className="admin-stat" key={item.label}>
            <dt>{item.label}</dt>
            <dd>{numberFormat.format(item.value)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
