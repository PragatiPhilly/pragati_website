"use server";

/** Previewing a look: a cookie on this browser, honoured only for signed-in admins. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { PREVIEW_COOKIE, isTheme } from "@/lib/theme";

export async function previewLookAction(form: FormData) {
  await requireAdmin();
  const look = form.get("look");
  if (!isTheme(look)) return;
  (await cookies()).set(PREVIEW_COOKIE, look, { path: "/", maxAge: 60 * 60 * 4, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  redirect("/");
}

export async function stopPreviewAction() {
  (await cookies()).delete(PREVIEW_COOKIE);
  redirect("/admin/settings#look");
}
