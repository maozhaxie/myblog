import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";

import { and, count, eq, gt, lte } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { getDb } from "./db";
import { admins, loginFailures, sessions } from "./db/schema";
import { verifyPassword } from "./password";

const sessionCookie = "blog_session";
const sessionLength = 7 * 24 * 60 * 60 * 1_000;
const failureWindow = 60_000;
const failureLimit = 5;
const tokenPattern = /^[a-zA-Z0-9_-]{43}$/;

const limited = { ok: false, message: "尝试次数过多，请稍后再试。" } as const;
const incorrect = { ok: false, message: "账号或密码错误" } as const;
type LoginResult = { ok: true } | { ok: false; message: string };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    sameSite: "lax",
    path: "/",
  } as const;
}

async function sourceIp() {
  if (process.env.TRUST_PROXY !== "true") return "local";

  const requestHeaders = await headers();
  const forwardedIp = requestHeaders.get("x-forwarded-for")?.split(",")[0];
  const candidate = (requestHeaders.get("x-real-ip") ?? forwardedIp)?.trim();
  return candidate && isIP(candidate) ? candidate : "local";
}

export async function getSession() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !tokenPattern.test(token)) return null;

  return getDb()
    .select({ adminId: admins.id, username: admins.username, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(admins, eq(sessions.adminId, admins.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, Date.now())))
    .get() ?? null;
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function login(username: string, password: string): Promise<LoginResult> {
  const db = getDb();
  const ip = await sourceIp();
  const recentFailures = (query: Pick<typeof db, "select">, now: number) =>
    query
      .select({ value: count() })
      .from(loginFailures)
      .where(and(eq(loginFailures.sourceIp, ip), gt(loginFailures.failedAt, now - failureWindow)))
      .get()?.value ?? 0;

  if (recentFailures(db, Date.now()) >= failureLimit) return limited;

  const normalizedUsername = username.trim();
  const admin = normalizedUsername.length <= 128
    ? db.select().from(admins).where(eq(admins.username, normalizedUsername)).get()
    : undefined;
  const passwordMatches = await verifyPassword(password, admin?.passwordHash);

  const now = Date.now();
  const token = randomBytes(32).toString("base64url");
  const result = db.transaction((tx): LoginResult => {
    if (recentFailures(tx, now) >= failureLimit) return limited;
    tx.delete(loginFailures).where(lte(loginFailures.failedAt, now - failureWindow)).run();

    if (!admin || !passwordMatches) {
      tx.insert(loginFailures).values({ sourceIp: ip, failedAt: now }).run();
      return incorrect;
    }

    const currentAdmin = tx.select().from(admins).where(eq(admins.id, admin.id)).get();
    if (currentAdmin?.passwordHash !== admin.passwordHash || currentAdmin.username !== admin.username) {
      tx.insert(loginFailures).values({ sourceIp: ip, failedAt: now }).run();
      return incorrect;
    }

    tx.delete(sessions).where(lte(sessions.expiresAt, now)).run();
    tx.insert(sessions)
      .values({ tokenHash: hashToken(token), adminId: admin.id, expiresAt: now + sessionLength })
      .run();
    return { ok: true };
  }, { behavior: "immediate" });

  if (result.ok) {
    (await cookies()).set(sessionCookie, token, {
      ...cookieOptions(),
      expires: new Date(now + sessionLength),
    });
  }
  return result;
}

export async function logout() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  if (token && tokenPattern.test(token)) {
    getDb().delete(sessions).where(eq(sessions.tokenHash, hashToken(token))).run();
  }
  cookieStore.set(sessionCookie, "", { ...cookieOptions(), maxAge: 0 });
}
