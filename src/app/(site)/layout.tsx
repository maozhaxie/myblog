import Link from "next/link";
import type { ReactNode } from "react";
import { SiteNav } from "@/components/site/site-nav";
import { siteConfig } from "../../../site.config";
import "./site.css";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell">
      <a className="site-skip-link" href="#main-content">跳到主要内容</a>
      <header className="site-masthead">
        <div className="site-container site-masthead__inner">
          <Link href="/" prefetch={false} className="site-brand">
            <span className="site-brand__mark" aria-hidden="true"><i /><i /><i /></span>
            <span>{siteConfig.name}</span>
          </Link>
          <SiteNav />
        </div>
      </header>
      <main id="main-content" className="site-container site-content" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="site-container site-footer__inner">
          <span>{siteConfig.name}</span>
          <Link href="/admin/login" prefetch={false}>管理后台</Link>
        </div>
      </footer>
    </div>
  );
}
