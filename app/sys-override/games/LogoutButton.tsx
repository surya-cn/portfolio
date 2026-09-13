"use client";

import { signOut } from "next-auth/react";

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/sys-override/login" })}
      className="font-mono text-sm uppercase underline decoration-[var(--accent-yellow)] decoration-2 underline-offset-4 hover:text-[var(--accent-yellow)] transition-colors"
    >
      TERMINATE_SESSION
    </button>
  );
}

