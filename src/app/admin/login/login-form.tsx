"use client";

import { useActionState, useState } from "react";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, { message: "" });

  const [username, setUsername] = useState("");

  return (
    <form action={action} className="admin-form">
      <div className="admin-field">
        <label htmlFor="username">账号</label>
        <input id="username" name="username" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} />
      </div>
      <div className="admin-field">
        <label htmlFor="password">密码</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state.message && <p className="admin-form-error" role="alert">{state.message}</p>}
      <button type="submit" className="button button-primary" disabled={pending}>
        {pending ? "正在登录…" : "登录"}
      </button>
    </form>
  );
}
