"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) {
      setError("Those details don't match. Try again.");
      setBusy(false);
      return;
    }
    // same URL: the server page now renders the resume editor
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5">
          <Lock className="h-5 w-5 text-zinc-300" aria-hidden />
        </span>
        <h1 className="text-[24px] font-semibold tracking-tight">Admin sign in</h1>
      </div>
      <label className="flex flex-col gap-2 text-[14px] text-zinc-300">
        Email
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="min-h-[48px] rounded-xl border border-white/15 bg-black/40 px-4 text-[16px] text-white outline-none transition-colors focus:border-emerald-400"
        />
      </label>
      <label className="flex flex-col gap-2 text-[14px] text-zinc-300">
        Password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="min-h-[48px] rounded-xl border border-white/15 bg-black/40 px-4 text-[16px] text-white outline-none transition-colors focus:border-emerald-400"
        />
      </label>
      {error && (
        <p role="alert" className="text-[14px] text-red-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="min-h-[48px] rounded-xl bg-white text-[16px] font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-60"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
