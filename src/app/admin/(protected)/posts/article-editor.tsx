"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Markdown } from "@/lib/markdown/markdown";
import type { ArticleFormState } from "../../actions";

type Article = {
  title: string;
  summary: string;
  bodyMarkdown: string;
  status: "draft" | "published";
};

type Props = {
  article?: Article;
  action: (state: ArticleFormState, data: FormData) => Promise<ArticleFormState>;
};

const emptyArticle: Article = { title: "", summary: "", bodyMarkdown: "", status: "draft" };

export function ArticleEditor({ article = emptyArticle, action }: Props) {
  const [result, formAction, pending] = useActionState(action, { message: "" });
  const [title, setTitle] = useState(article.title);
  const [summary, setSummary] = useState(article.summary);
  const [body, setBody] = useState(article.bodyMarkdown);
  const published = article.status === "published";
  const submitOptions = published
    ? [{ status: "published", label: "保存修改" }, { status: "draft", label: "保存并撤回" }]
    : [{ status: "draft", label: "保存草稿" }, { status: "published", label: "发布文章" }];
  const errors = result.fieldErrors;
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (errors) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [errors]);

  return (
    <form ref={form} action={formAction} className="admin-editor admin-form" aria-busy={pending} noValidate>
      <div className="admin-field">
        <div className="admin-field-label">
          <label htmlFor="post-title">标题 <span className="admin-field-required" aria-hidden="true">*</span></label>
          <span id="post-title-limit">{Array.from(title).length} / 200</span>
        </div>
        <input
          id="post-title" name="title" required value={title}
          aria-invalid={errors?.title ? true : undefined}
          aria-describedby={errors?.title ? "post-title-error post-title-limit" : "post-title-limit"}
          onChange={(event) => setTitle(event.target.value)}
        />
        {errors?.title && <p id="post-title-error" className="admin-field-error">{errors.title}</p>}
      </div>
      <div className="admin-field">
        <div className="admin-field-label">
          <label htmlFor="post-summary">摘要</label>
          <span id="post-summary-limit">{Array.from(summary).length} / 500</span>
        </div>
        <textarea
          id="post-summary" name="summary" rows={3} value={summary}
          aria-invalid={errors?.summary ? true : undefined}
          aria-describedby={errors?.summary ? "post-summary-error post-summary-limit" : "post-summary-limit"}
          onChange={(event) => setSummary(event.target.value)}
        />
        {errors?.summary && <p id="post-summary-error" className="admin-field-error">{errors.summary}</p>}
      </div>
      <div className="admin-editor-columns">
        <div className="admin-field">
          <label htmlFor="post-body">Markdown 正文</label>
          <textarea
            id="post-body" name="bodyMarkdown" rows={14} value={body}
            className="admin-editor-input" spellCheck={false}
            aria-invalid={errors?.bodyMarkdown ? true : undefined}
            aria-describedby={errors?.bodyMarkdown ? "post-body-error" : undefined}
            onChange={(event) => setBody(event.target.value)}
          />
          {errors?.bodyMarkdown && <p id="post-body-error" className="admin-field-error">{errors.bodyMarkdown}</p>}
        </div>
        <section className="admin-field admin-editor-preview" aria-labelledby="post-preview-title">
          <h2 id="post-preview-title">实时预览</h2>
          <div className="admin-preview-content">
            {body.trim() ? <Markdown source={body} /> : <p className="admin-muted">输入正文后，这里会显示预览。</p>}
          </div>
        </section>
      </div>
      {result.message && <p className="admin-form-error" role="alert">{result.message}</p>}
      <div className="admin-editor-actions">
        {submitOptions.map(({ status, label }) => (
          <button
            key={status}
            className={status === "published" ? "button button-primary" : "button button-secondary"}
            type="submit" name="status" value={status} disabled={pending}
          >
            {label}
          </button>
        ))}
        <Link className="button admin-button-plain" href="/admin/posts">返回列表</Link>
      </div>
    </form>
  );
}
