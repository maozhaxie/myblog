"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteNav() {
  const path = usePathname();
  const isHomeSection = path === "/" || path.startsWith("/posts/");

  return (
    <nav className="site-nav" aria-label="站点导航">
      <Link href="/" prefetch={false} className={isHomeSection ? "is-active" : undefined} aria-current={path === "/" ? "page" : undefined}>首页</Link>
      <Link href="/about" className={path === "/about" ? "is-active" : undefined} aria-current={path === "/about" ? "page" : undefined}>关于我</Link>
    </nav>
  );
}
