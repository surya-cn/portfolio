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

  const inputClasses = "w-full bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-3 font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-yellow)] transition-colors cursor-text";
  const labelClasses = "block font-heading text-[14px] text-[var(--text-secondary)] uppercase tracking-widest mb-2 flex items-center gap-2";

  return (
    <>
      <MatrixRain active={status === "success"} />
      
      <div className="relative z-10 bg-[var(--bg-secondary)] p-8 border-4 border-[var(--border)] shadow-pixel w-full max-w-2xl mx-auto">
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
                className="px-6 py-2 border-2 border-[var(--border)] hover:border-[var(--accent-yellow)] hover:text-[var(--accent-yellow)] transition-colors uppercase text-[14px] tracking-widest font-heading"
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
                    <span className="text-[var(--accent-yellow)]">{">"}</span> Name
                  </label>
                  <input required type="text" className={inputClasses} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="guest_user" />
                </div>
                <div>
                  <label className={labelClasses}>
                    <span className="text-[var(--accent-yellow)]">{">"}</span> Email
                  </label>
                  <input required type="email" className={inputClasses} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="guest@network.local" />
                </div>
              </div>

              <div>
                <label className={labelClasses}>
                  <span className="text-[var(--accent-yellow)]">{">"}</span> Subject
                </label>
                <input required type="text" className={inputClasses} value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} placeholder="Specify intent..." />
              </div>

              <div>
                <label className={labelClasses}>
                  <span className="text-[var(--accent-yellow)]">{">"}</span> Message
                </label>
                <textarea required rows={5} className={`${inputClasses} resize-none`} value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} placeholder="Initialize payload..." />
              </div>

              {status === "error" && (
                <div className="text-[var(--accent-red)] font-mono text-[14px] animate-pulse">
                  Error: Payload rejected. Ensure your email is valid and reachable.
                </div>
              )}

              <motion.button
                whileHover={status === "sending" ? undefined : { scale: 1.02, y: -2 }}
                whileTap={status === "sending" ? undefined : { scale: 0.97, y: 0 }}
                transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                disabled={status === "sending"}
                className={`w-full py-4 font-heading font-bold uppercase tracking-widest border-4 transition-colors
                  ${status === "sending" 
                    ? "bg-[var(--border)] text-[var(--text-secondary)] border-[var(--border)] cursor-wait" 
                    : "bg-[var(--accent-yellow)] text-[var(--text-primary)] dark:text-[#0a0612] border-[var(--accent-yellow)] hover:shadow-pixel-yellow shadow-pixel"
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
