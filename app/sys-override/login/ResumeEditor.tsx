"use client";

import { useFormState, useFormStatus } from "react-dom";
import { signOut } from "next-auth/react";
import { ExternalLink, Download, FileText, LogOut } from "lucide-react";
import { updateResumeUrl, type ResumeSaveState } from "@/app/actions/resume";
import { RESUME_ROUTE } from "@/lib/routes";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-[48px] rounded-xl bg-white px-6 text-[16px] font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60"
    >
      {pending ? "Saving…" : "Save link"}
    </button>
  );
}

/**
 * Private resume settings: one link that every "Download resume" button, the classic-site terminal
 * and the 3D world's server racks use (all of them go through /resume).
 */
export default function ResumeEditor({ current, fallback, email }: { current: string; fallback: string; email?: string | null }) {
  const [state, action] = useFormState<ResumeSaveState | null, FormData>(updateResumeUrl, null);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5">
            <FileText className="h-5 w-5 text-zinc-300" aria-hidden />
          </span>
          <div>
            <h1 className="text-[24px] font-semibold tracking-tight">Resume link</h1>
            {email && <p className="text-[14px] text-zinc-400">{email}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/sys-override/login" })}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 px-3 text-[14px] text-zinc-300 transition-colors hover:border-white/40 hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sign out
        </button>
      </header>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <p className="text-[14px] text-zinc-400">Live link</p>
        <p className="mt-1 break-all text-[15px] text-zinc-100">{current || "Not set"}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={RESUME_ROUTE} target="_blank" rel="noopener" className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 px-3 text-[14px] text-zinc-200 hover:border-white/40">
            <Download className="h-4 w-4" aria-hidden />
            Test download
          </a>
          <a href={`${RESUME_ROUTE}?view`} target="_blank" rel="noopener" className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 px-3 text-[14px] text-zinc-200 hover:border-white/40">
            <ExternalLink className="h-4 w-4" aria-hidden />
            Open
          </a>
        </div>
      </section>

      <form action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-[14px] text-zinc-300">
          New link
          <input
            name="url"
            type="url"
            inputMode="url"
            required
            defaultValue={current}
            placeholder="https://drive.google.com/file/d/…/view"
            className="min-h-[48px] rounded-xl border border-white/15 bg-black/40 px-4 text-[16px] text-white outline-none transition-colors focus:border-emerald-400"
          />
        </label>
        <p className="text-[13px] leading-relaxed text-zinc-400">
          Google Drive share links download directly; set the file to &ldquo;Anyone with the link&rdquo;. Any other https link opens as is.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <SaveButton />
          {state && (
            <p role="status" className={`text-[14px] ${state.ok ? "text-emerald-400" : "text-red-400"}`}>
              {state.message}
            </p>
          )}
        </div>
      </form>

      <p className="border-t border-white/10 pt-5 text-[13px] text-zinc-500">
        Default if nothing is saved: <span className="break-all text-zinc-400">{fallback}</span>
      </p>
    </div>
  );
}
