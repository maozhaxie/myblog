import Link from "next/link";

export function MissingPage() {
  return (
    <div className="site-error__inner">
      <span className="site-error__code">404</span>
      <h1>页面未找到</h1>
      <Link href="/" prefetch={false} className="site-text-link">
        返回首页
      </Link>
    </div>
  );
}
