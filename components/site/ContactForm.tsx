"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CONTACT_FORM_CONFIG, CONTACT_COPY } from "@/lib/content";
import { Magnetic } from "@/components/site/fx/motion";
import GlassShatter from "@/components/site/fx/GlassShatter";

type Field = "name" | "email" | "subject" | "message";
const LABELS: Record<Field, string> = {
  name: "Your name",
  email: "Email",
  subject: "Subject (optional)",
  message: "Message",
};
const AUTOCOMPLETE: Record<Field, string> = {
  name: "name",
  email: "email",
  subject: "off",
  message: "off",
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Contact form posting to the existing /api/contact (Resend). Visible labels, errors next to
 * their field, limits from CONTACT_FORM_CONFIG, the shared honeypot, and live status for screen readers.
 */
export default function ContactForm() {
  const cfg = CONTACT_FORM_CONFIG.fields;
  const hp = CONTACT_FORM_CONFIG.honeypotFieldName;
  const [values, setValues] = useState<Record<Field, string>>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [trap, setTrap] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [serverError, setServerError] = useState("");

  const validate = () => {
    const e: Partial<Record<Field, string>> = {};
    if (!values.name.trim()) e.name = "Please enter your name.";
    if (!values.email.trim()) e.email = "Please enter your email.";
    else if (!EMAIL_RE.test(values.email.trim()))
      e.email = "That email doesn't look right.";
    if (!values.message.trim()) e.message = "Please write a message.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (status === "sending") return;
    if (!validate()) return;
    if (trap) {
      setStatus("sent"); // bot filled the hidden field: pretend success, send nothing
      return;
    }
    setStatus("sending");
    setServerError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          subject: values.subject.trim() || "Portfolio enquiry",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong.");
      }
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setServerError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    }
  };

  const input = (f: Field, multiline = false) => {
    const id = `contact-${f}`;
    const err = errors[f];
    const common = {
      id,
      name: f,
      value: values[f],
      maxLength: cfg[f].maxLength,
      autoComplete: AUTOCOMPLETE[f],
      placeholder: " ",
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `${id}-error` : undefined,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        setValues((v) => ({ ...v, [f]: e.target.value }));
        if (errors[f]) setErrors((x) => ({ ...x, [f]: undefined }));
      },
      className: `peer w-full border-0 border-b bg-transparent px-0 pb-3 pt-8 font-display text-[22px] text-[var(--site-text)] transition-colors duration-200 focus:outline-none focus:ring-0 sm:text-[26px] ${
        err ? "border-[#f87171]" : "border-[var(--site-border-strong)]"
      }`,
    };
    return (
      <div className="field relative">
        {multiline ? (
          <textarea
            {...common}
            rows={4}
            className={`${common.className} resize-y leading-snug`}
          />
        ) : (
          <input {...common} type={f === "email" ? "email" : "text"} />
        )}
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-0 top-8 origin-left text-[20px] text-[var(--site-faint)] transition-transform duration-300 [transition-timing-function:var(--ease-out)] peer-focus:-translate-y-7 peer-focus:scale-[0.7] peer-focus:text-[var(--fix)] peer-[:not(:placeholder-shown)]:-translate-y-7 peer-[:not(:placeholder-shown)]:scale-[0.7] sm:text-[24px]"
        >
          {LABELS[f]}
        </label>
        <span
          aria-hidden
          className="field-bar absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-[var(--fix)] transition-transform duration-500 [transition-timing-function:var(--ease-out)] peer-focus:scale-x-100"
        />
        <div className="mt-2 flex justify-between gap-4">
          <p id={`${id}-error`} className="text-[14px] text-[#fca5a5]">
            {err}
          </p>
          {f === "message" && (
            <p
              className="font-site-mono text-[14px] text-[var(--site-faint)]"
              aria-hidden
            >
              {values.message.length}/{cfg.message.maxLength}
            </p>
          )}
        </div>
      </div>
    );
  };

  const reset = () => {
    setValues({ name: "", email: "", subject: "", message: "" });
    setTrap("");
    setStatus("idle");
  };

  return (
    <>
      {status === "sent" && (
        <GlassShatter
          title={CONTACT_COPY.successTitle}
          body={CONTACT_COPY.successBody}
          homeLabel={CONTACT_COPY.homeLabel}
          againLabel={CONTACT_COPY.againLabel}
          onClose={reset}
        />
      )}
      <form onSubmit={submit} noValidate className="space-y-8">
        <div className="grid gap-8 sm:grid-cols-2">
          {input("name")}
          {input("email")}
        </div>
        {input("subject")}
        {input("message", true)}
        {/* Honeypot: hidden from people and assistive tech, bots fill it */}
        <div
          aria-hidden
          className="absolute -left-[9999px] h-px w-px overflow-hidden"
        >
          <label htmlFor={hp}>Leave this field empty</label>
          <input
            id={hp}
            name={hp}
            tabIndex={-1}
            autoComplete="off"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-6 pt-2">
          <Magnetic>
            <button
              type="submit"
              disabled={status === "sending"}
              className="site-btn site-btn--solid inline-flex min-h-[60px] items-center gap-3 rounded-full bg-[var(--site-accent)] px-9 text-[17px] font-semibold text-[#0b0c0e] disabled:opacity-60"
            >
              {status === "sending"
                ? `${CONTACT_COPY.sending}…`
                : CONTACT_COPY.submit}{" "}
              {status !== "sending" && (
                <ArrowRight className="h-5 w-5" aria-hidden />
              )}
            </button>
          </Magnetic>
          <p
            role="status"
            aria-live="polite"
            className="text-[15px] text-[#fca5a5]"
          >
            {status === "error"
              ? `${serverError} Your message is still here; please try again.`
              : ""}
          </p>
        </div>
      </form>
    </>
  );
}
