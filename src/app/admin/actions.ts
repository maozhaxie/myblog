"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { login, logout, requireAdmin } from "@/lib/server/auth";
import {
  createPost,
  deletePost,
  getAdminPost,
  PostValidationError,
  updatePost,
  type PostInput,
} from "@/lib/server/posts";

export type LoginState = { message: string };
export type ArticleFormState = {
  message: string;
  fieldErrors?: Partial<Record<"title" | "summary" | "bodyMarkdown", string>>;
};
export type DeleteState = { message: string };

function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function postFromForm(formData: FormData, fallbackStatus: PostInput["status"] = "draft"): PostInput {
  const status = readField(formData, "status");
  return {
    title: readField(formData, "title"),
    summary: readField(formData, "summary"),
    bodyMarkdown: readField(formData, "bodyMarkdown"),
    status: status === "published" || status === "draft" ? status : fallbackStatus,
  };
}

function refreshPostPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  if (slug) {
    revalidatePath("/posts/" + slug);
  }
}

export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const result = await login(readField(formData, "username"), readField(formData, "password"));
  if (!result.ok) {
    return { message: result.message };
  }

  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

function saveError(error: unknown): ArticleFormState {
  if (error instanceof PostValidationError) {
    return { message: "请检查标出的内容，然后重试。", fieldErrors: error.fieldErrors };
  }
  console.error("保存文章失败", error);
  return { message: "暂时无法保存文章，请稍后重试。" };
}

export async function createPostAction(_state: ArticleFormState, formData: FormData): Promise<ArticleFormState> {
  await requireAdmin();
  const input = postFromForm(formData);
  let id: number;
  try {
    id = await createPost(input);
  } catch (error) {
    return saveError(error);
  }

  refreshPostPages((await getAdminPost(id))?.slug);
  redirect("/admin/posts/" + id + "/edit?notice=" + (input.status === "published" ? "published" : "draft"));
}

export async function updatePostAction(id: number, _state: ArticleFormState, formData: FormData): Promise<ArticleFormState> {
  await requireAdmin();
  const post = await getAdminPost(id);
  if (!post) {
    return { message: "这篇文章已不存在，返回文章管理查看最新列表。" };
  }

  const input = postFromForm(formData, post.status);
  try {
    if (!await updatePost(id, input)) {
      return { message: "这篇文章已不存在，返回文章管理查看最新列表。" };
    }
  } catch (error) {
    return saveError(error);
  }

  refreshPostPages(post.slug);
  const notice = input.status === "draft"
    ? (post.status === "published" ? "withdrawn" : "draft")
    : (post.status === "draft" ? "published" : "saved");
  redirect("/admin/posts/" + id + "/edit?notice=" + notice);
}

export async function deletePostAction(id: number): Promise<DeleteState> {
  await requireAdmin();
  const post = await getAdminPost(id);

  if (post) {
    try {
      await deletePost(id);
    } catch (error) {
      console.error("删除文章失败", error);
      return { message: "暂时无法删除文章，请稍后重试。" };
    }
  }

  refreshPostPages(post?.slug);
  return { message: "" };
}
