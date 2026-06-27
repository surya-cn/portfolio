"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import MatrixRain from "@/components/effects/MatrixRain";

interface ContactFormProps {
  onStatusChange?: (status: "idle" | "sending" | "success" | "error") => void;
}

export default function ContactForm({ onStatusChange }: ContactFormProps = {}) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [formData, setFormData] = useState({ name: "", email: "", subject: "", message: "" });

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (status === "success") {
      timeout = setTimeout(() => {
        setStatus("idle");
        onStatusChange?.("idle");
      }, 10000);
    }
    return () => clearTimeout(timeout);
  }, [status, onStatusChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    onStatusChange?.("sending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error("Failed to send message");
      
      setStatus("success");
      onStatusChange?.("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      console.error(err);
      setStatus("error");
      onStatusChange?.("error");
    }
  };

  const inputClasses = "w-full bg-black/50 border border-[var(--border)] rounded px-4 py-3 font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-green)] transition-colors";
  const labelClasses = "block font-mono text-xs text-[var(--text-secondary)] uppercase tracking-widest mb-2 flex items-center gap-2";

  return (
    <>
      <MatrixRain active={status === "success"} />
      
      <div className="relative z-10 glass-card p-8 rounded-xl w-full max-w-2xl mx-auto neon-border">
        <AnimatePresence mode="wait">
          {status === "success" ? (
            <motion.div 
              key="success"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-20 text-center flex flex-col items-center justify-center font-mono"
            >
              <span className="text-4xl mb-4">✓</span>
              <p className="text-[var(--accent-green)] text-xl mb-2">Message sent successfully.</p>
              <p className="text-[var(--text-secondary)] text-sm mb-8">Connection closed. Returning to terminal...</p>
              <button 
                onClick={() => {
                  setStatus("idle");
                  onStatusChange?.("idle");
                }}
                className="px-6 py-2 border border-[var(--border)] hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] transition-colors uppercase text-xs tracking-widest"
              >
                Reset Connection
              </button>
            </motion.div>
          ) : (
            <motion.form 
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="space-y-6 relative"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={labelClasses}>
                    <span className="text-[var(--accent-cyan)]">{">"}</span> Name
                  </label>
                  <input required type="text" className={inputClasses} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="guest_user" />
                </div>
                <div>
                  <label className={labelClasses}>
                    <span className="text-[var(--accent-cyan)]">{">"}</span> Email
                  </label>
                  <input required type="email" className={inputClasses} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="guest@network.local" />
                </div>
              </div>

              <div>
                <label className={labelClasses}>
                  <span className="text-[var(--accent-cyan)]">{">"}</span> Subject
                </label>
                <input required type="text" className={inputClasses} value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} placeholder="Specify intent..." />
              </div>

              <div>
                <label className={labelClasses}>
                  <span className="text-[var(--accent-cyan)]">{">"}</span> Message
                </label>
                <textarea required rows={5} className={`${inputClasses} resize-none`} value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} placeholder="Initialize payload..." />
              </div>

              {status === "error" && (
                <div className="text-[var(--accent-red)] font-mono text-xs animate-pulse">
                  Error: Payload rejected. Ensure your email is valid and reachable.
                </div>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={status === "sending"}
                className={`w-full py-4 font-mono font-bold uppercase tracking-widest border transition-all
                  ${status === "sending" 
                    ? "bg-[var(--border)] text-[var(--text-secondary)] border-[var(--border)] cursor-wait" 
                    : "bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--accent-cyan)] hover:bg-[var(--accent-cyan)] hover:text-black shadow-[0_0_15px_var(--border-glow)]"
                  }
                `}
              >
                {status === "sending" ? "Transmitting..." : "Execute Post"}
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
