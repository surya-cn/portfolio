"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ScrambleText from "@/components/ui/ScrambleText";
import { motion } from "framer-motion";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      setError("Invalid credentials. Access denied.");
      setIsLoading(false);
    } else {
      router.push("/sys-override/games");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-primary)] px-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-[var(--bg-secondary)] border-4 border-[var(--border)] shadow-pixel p-8"
      >
        <div className="text-[var(--accent-purple)] font-mono text-sm uppercase tracking-widest mb-4 flex items-center gap-2">
          <span className="w-2 h-2 bg-[var(--accent-cyan)] animate-pulse" />
          <ScrambleText text="> SECURE_LOGIN.exe" />
        </div>
        
        <h1 className="text-2xl font-heading font-bold text-[var(--text-primary)] mb-8">
          SYS OVERRIDE
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono text-[var(--text-secondary)] uppercase">Admin Email</label>
            <input 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-3 font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-yellow)] transition-colors"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono text-[var(--text-secondary)] uppercase">Passphrase</label>
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-3 font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-yellow)] transition-colors"
              required
            />
          </div>

          {error && (
            <p className="text-red-500 font-mono text-sm uppercase tracking-wider animate-pulse">
              {error}
            </p>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-4 mt-2 font-heading font-bold uppercase tracking-widest border-4 transition-all bg-[var(--accent-yellow)] text-black border-[var(--accent-yellow)] hover:-translate-y-1 hover:shadow-pixel-yellow shadow-pixel disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {isLoading ? "AUTHENTICATING..." : "LOGIN"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
