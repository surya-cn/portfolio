"use client";

import { signOut } from "next-auth/react";
import { ROUTES } from "@/lib/routes";

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: ROUTES.games })}
      className="font-mono text-sm uppercase underline decoration-[var(--accent-yellow)] decoration-2 underline-offset-4 hover:text-[var(--accent-yellow)] transition-colors"
    >
      TERMINATE_SESSION
    </button>
  );
}

