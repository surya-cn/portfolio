"use server";

import { getServerSession } from "next-auth/next";
import { revalidateTag } from "next/cache";
import { authOptions } from "@/lib/auth";
import { isValidResumeUrl, saveResumeUrl, RESUME_TAG } from "@/lib/resume";

export interface ResumeSaveState {
  ok: boolean;
  message: string;
}

/** Admin only: replace the live resume link used by every page, the terminal and the 3D world. */
export async function updateResumeUrl(_prev: ResumeSaveState | null, formData: FormData): Promise<ResumeSaveState> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, message: "Your session expired. Sign in again." };

  const url = String(formData.get("url") ?? "").trim();
  if (!isValidResumeUrl(url)) return { ok: false, message: "Enter a full https:// link (up to 500 characters)." };

  try {
    await saveResumeUrl(url);
  } catch (err) {
    console.error("[resume] save failed:", err);
    return { ok: false, message: "Could not save the link. Check the Supabase settings and try again." };
  }
  revalidateTag(RESUME_TAG);
  return { ok: true, message: "Saved. Every resume button now uses the new link." };
}
