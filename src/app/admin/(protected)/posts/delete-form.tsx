"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { deletePostAction } from "../../actions";

export function DeletePostButton({ id, title }: { id: number; title: string }) {
  const opener = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [state, action, pending] = useActionState(deletePostAction.bind(null, id), { message: "" });

  useEffect(() => {
    if (!pending && !state.message && dialog.current?.open) {
      dialog.current?.close();
    }
  }, [pending, state]);

  return (
    <>
      <button
        ref={opener}
        type="button"
        className="admin-action-link admin-action-danger"
        aria-label={"删除「" + title + "」"}
        onClick={() => dialog.current?.showModal()}
      >
        删除
      </button>
      <dialog
        ref={dialog}
        className="admin-dialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onClose={() => opener.current?.focus()}
      >
        <h2 id={titleId}>删除文章？</h2>
        <p id={descriptionId}>「{title}」将永久删除，无法恢复。</p>
        {state.message && <p role="alert" className="admin-form-error">{state.message}</p>}
        <form action={action} className="admin-dialog-actions">
          <button type="button" className="button button-secondary" disabled={pending} onClick={() => dialog.current?.close()}>取消</button>
          <button type="submit" className="button button-danger" disabled={pending}>
            {pending ? "正在删除…" : "确认删除"}
          </button>
        </form>
      </dialog>
    </>
  );
}
