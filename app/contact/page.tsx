"use client";

import { useState } from "react";

import { motion } from "framer-motion";
import ScrambleText from "@/components/ui/ScrambleText";
import ContactForm from "@/components/contact/ContactForm";
import ContactInfo from "@/components/contact/ContactInfo";
import ContactBackground from "@/components/ui/ContactBackground";

export default function ContactPage() {
  const [formStatus, setFormStatus] = useState<string>("idle");

  return (
    <main className="relative min-h-screen pt-32 pb-24 flex flex-col items-center">
      {formStatus !== "success" && <ContactBackground />}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
        
        {/* Left: Info & Terminal text */}
        <div className="flex flex-col gap-8">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-[var(--accent-purple)] font-mono text-sm uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-[var(--accent-purple)] animate-pulse" />
              <ScrambleText text="> ESTABLISH_CONNECTION.sh" />
            </div>
            
            <h1 className="text-4xl md:text-6xl font-heading font-bold text-[var(--text-primary)] mb-6">
              Initiate Handshake
            </h1>
            
            <p className="text-[var(--text-secondary)] font-sans text-lg max-w-md">
              Whether you need deep technical validation, automated QA solutions, or want to discuss a potential role — my network is always listening.
            </p>
          </motion.div>

          <ContactInfo />
        </div>

        {/* Right: Form */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <ContactForm onStatusChange={setFormStatus} />
        </motion.div>

      </div>
    </main>
  );
}
