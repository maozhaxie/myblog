import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { siteConfig } from "../../../../site.config";
import { logoutAction } from "../actions";
import { AdminNav } from "../admin-nav";

export default async function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAdmin();

  return (
    <>
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <Link href="/admin" className="admin-brand">
            <span>{siteConfig.name}</span>
          </Link>
          <AdminNav />
          <div className="admin-account">
            <span className="admin-account-name">{session.username}</span>
            <Link href="/" className="admin-back-link">查看博客</Link>
            <form action={logoutAction}>
              <button className="button admin-button-plain" type="submit">退出登录</button>
            </form>
          </div>
        </div>
      </header>
      <main id="admin-main" className="admin-main">{children}</main>
    </>
  );
}
