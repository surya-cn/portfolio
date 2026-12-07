import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getResumeUrl } from "@/lib/resume";
import { PERSONAL_INFO } from "@/lib/content";
import LoginForm from "./LoginForm";
import ResumeEditor from "./ResumeEditor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** Private admin: sign in, then manage the resume link. Not linked from anywhere public. */
export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  const current = session ? await getResumeUrl() : "";

  return (
    <main style={{ fontFamily: FONT }} className="flex min-h-[100dvh] items-center justify-center bg-[#08090b] px-5 py-12 text-white antialiased">
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl sm:p-9">
        {session ? <ResumeEditor current={current} fallback={PERSONAL_INFO.resumeUrl ?? ""} email={session.user?.email} /> : <LoginForm />}
      </div>
    </main>
  );
}
