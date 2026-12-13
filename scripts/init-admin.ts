import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { stdin, stdout } from "node:process";

import { loadEnvConfig } from "@next/env";

import { getDb } from "../src/lib/server/db";
import { admins } from "../src/lib/server/db/schema";
import { hashPassword, validPasswordInput } from "../src/lib/server/password";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

async function readCredentials() {
  if (!stdin.isTTY) {
    const input = createInterface({ input: stdin, crlfDelay: Infinity });
    const answers: string[] = [];
    for await (const line of input) {
      answers.push(line);
      if (answers.length === 2) break;
    }
    input.close();
    return { username: answers[0] ?? "", password: answers[1] ?? "" };
  }

  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) stdout.write(chunk);
      done();
    },
  });
  const input = createInterface({ input: stdin, output, terminal: true, historySize: 0 });
  const cancel = new AbortController();
  input.on("SIGINT", () => cancel.abort());

  try {
    const options = { signal: cancel.signal };
    const username = await input.question("管理员账号：", options);
    muted = true;
    stdout.write("管理员密码：");
    const password = await input.question("", options);
    stdout.write("\n再次输入密码：");
    const confirmation = await input.question("", options);
    stdout.write("\n");
    if (password !== confirmation) throw new Error("两次输入的密码不一致。");
    return { username, password };
  } finally {
    input.close();
  }
}

async function main() {
  const db = getDb();
  if (db.select({ id: admins.id }).from(admins).get()) {
    throw new Error("管理员已经初始化。");
  }

  const credentials = await readCredentials();
  const username = credentials.username.trim();
  if (!username || username.length > 128) {
    throw new Error("账号不能为空，且长度不能超过 128。");
  }
  if (!validPasswordInput(credentials.password)) {
    throw new Error("密码不能为空，且 UTF-8 编码不能超过 1024 字节。");
  }

  const passwordHash = await hashPassword(credentials.password);
  const result = db.insert(admins)
    .values({ id: 1, username, passwordHash })
    .onConflictDoNothing()
    .run();
  if (!result.changes) throw new Error("管理员已经初始化。");
  console.log("管理员已创建。");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message.includes("no such table: admins") ? "请先运行 npm run db:migrate。" : message);
  process.exitCode = 1;
});
