import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import { siteConfig } from "../../../../site.config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "管理员登录" };

export default async function LoginPage() {
  if (await getSession()) {
    redirect("/admin");
  }

  return (
    <main className="admin-login">
      <Link href="/" className="admin-brand">
        <span>{siteConfig.name}</span>
      </Link>
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <h1 id="admin-login-title">管理员登录</h1>
        <LoginForm />
      </section>
      <Link href="/" className="admin-back-link">返回博客</Link>
    </main>
  );
}
