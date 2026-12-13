"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="管理后台">
      <Link href="/admin" aria-current={pathname === "/admin" ? "page" : undefined}>仪表盘</Link>
      <Link
        href="/admin/posts"
        aria-current={pathname === "/admin/posts" ? "page" : pathname.startsWith("/admin/posts/") ? "location" : undefined}
      >
        文章管理
      </Link>
    </nav>
  );
}
