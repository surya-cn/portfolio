"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Shield, Gamepad2, ExternalLink, Terminal, ChevronLeft, ChevronRight, Dog, Target as TargetIcon, Sparkles, Waves, Compass, Mail, Send, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { InteractionTarget } from "./CharacterController";
import MarioRunner from "@/components/games/MarioRunner";
import SpaceInvadersDX from "@/components/games/SpaceInvadersDX";
import BlockMatrix from "@/components/games/BlockMatrix";
import { ARCADE_TITLES } from "@/components/games/arcadeConfig";
import { useContent, Product, Project, Experience, CONTACT_FORM_CONFIG } from "@/lib/content";
import { commsTransmissionStore } from "@/lib/world/commsTransmissionStore";
import { cameraTelemetry } from "@/lib/world/cameraTelemetry";
import { ROUTES } from "@/lib/routes";

interface InteractionOverlayProps {
  target: InteractionTarget | null;
  isOpen: boolean;
  onClose: (reason?: "esc" | "gesture") => void;
  dayFactor?: number;
}

// =========================================================================
// REAL PROJECT POD SUMMARY DETAILS DYNAMICALLY RESOLVED FROM lib/content
// =========================================================================

interface PodDetailDef {
  organization: string;
  role: string;
  summary: string;
  tags: string[];
  linkText: string;
  linkHref: string;
}

function resolvePodDetails(
  id: string,
  content: { products: Product[]; projects: Project[]; experiences: Experience[] }
): PodDetailDef | null {
  const prod = content.products.find((p) => p.id === id);
  if (prod) {
    return {
      organization: prod.type,
      role: prod.name,
      summary: prod.description,
      tags: prod.tags || [],
      linkText: "View Source on GitHub",
      linkHref: prod.url || ROUTES.products,
    };
  }

  const proj = content.projects.find((p) => p.id === id);
  if (proj) {
    return {
      organization: proj.subtitle,
      role: proj.name,
      summary: proj.description.join(" "),
      tags: proj.tags || [],
      linkText: "View Project Dossier",
      linkHref: ROUTES.about,
    };
  }

  const exp = content.experiences.find((e) => e.id === id);
  if (exp) {
    return {
      organization: exp.company,
      role: exp.role,
      summary: exp.bullets.join(" "),
      tags: exp.tags || [],
      linkText: "View Full Experience in Career Dossier",
      linkHref: ROUTES.about,
    };
  }

  return null;
}

// =========================================================================
// MAIN INTERACTION OVERLAY MODAL (Locked Fixed Palette, Compact Type Scale)
// =========================================================================

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
  [key: string]: string;
}

export default function InteractionOverlay({
  target,
  isOpen,
  onClose,
}: InteractionOverlayProps) {
  const content = useContent();
  const [consolePage, setConsolePage] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Contact Form State
  const [contactData, setContactData] = useState<ContactFormData>({
    name: "",
    email: "",
    subject: "",
    message: "",
    [CONTACT_FORM_CONFIG.honeypotFieldName]: "",
  });
  const [contactStatus, setContactStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [contactErrorMessage, setContactErrorMessage] = useState<string | null>(null);

  // Field refs for focus on validation error
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  // Success auto-close timer (exactly 1.0s), then trigger cinematic
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    let didTrigger = false;

    if (contactStatus === "sent") {
      const trigger = () => {
        if (didTrigger) return;
        didTrigger = true;
        onClose("gesture");
        setContactStatus("idle");
        setContactData({
          name: "",
          email: "",
          subject: "",
          message: "",
          [CONTACT_FORM_CONFIG.honeypotFieldName]: "",
        });
        setContactErrorMessage(null);
        const currentCamPos = cameraTelemetry.pos;
        const currentLookAt = cameraTelemetry.lookAt;
        commsTransmissionStore.startCinematic({
          currentCamPos,
          currentLookAt,
        });
      };

      timer = setTimeout(trigger, 1000);

      return () => {
        if (timer) clearTimeout(timer);
        if (!didTrigger) {
          trigger();
        }
      };
    }
  }, [contactStatus, onClose]);

  // Reset form status when modal closes so re-interacting is always ready for a new dispatch
  useEffect(() => {
    if (!isOpen) {
      setContactStatus("idle");
      setContactData({
        name: "",
        email: "",
        subject: "",
        message: "",
        [CONTACT_FORM_CONFIG.honeypotFieldName]: "",
      });
      setContactErrorMessage(null);
    }
  }, [isOpen]);

  // Diagnostic Logs Step 3 & Step 4
  useEffect(() => {
    if (isOpen && target?.type === "postbox") {
      if (process.env.NEXT_PUBLIC_E2E || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"))) {
        console.log("[POSTBOX INTERACTION] Step 3: overlay mounting -> Form displayed immediately (compact density, locked palette)");
        console.log("[POSTBOX INTERACTION] Step 4: form ready for user input (cursor FREE, pointer lock exited)");
      }
    }
  }, [isOpen, target]);

  // Handle Contact Submit with Validation and Honeypot
  const handleContactSubmit = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (contactStatus === "sending") return;

    // Honeypot check: silent rejection
    if (contactData[CONTACT_FORM_CONFIG.honeypotFieldName as keyof typeof contactData]) {
      console.warn("[POSTBOX INTERACTION] Honeypot field triggered - dropping payload");
      setContactStatus("sent");
      return;
    }

    // Validation
    const trimmedName = contactData.name.trim();
    const trimmedEmail = contactData.email.trim();
    const trimmedMessage = contactData.message.trim();

    if (!trimmedName) {
      setContactErrorMessage(CONTACT_FORM_CONFIG.errorMessages.nameRequired);
      setContactStatus("error");
      nameInputRef.current?.focus();
      return;
    }

    if (!trimmedEmail) {
      setContactErrorMessage(CONTACT_FORM_CONFIG.errorMessages.emailRequired);
      setContactStatus("error");
      emailInputRef.current?.focus();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setContactErrorMessage(CONTACT_FORM_CONFIG.errorMessages.emailInvalid);
      setContactStatus("error");
      emailInputRef.current?.focus();
      return;
    }

    const domain = trimmedEmail.split("@")[1]?.toLowerCase() || "";
    const fakeDomains = ["test.com", "example.com", "fake.com", "email.com", "domain.com"];
    if (fakeDomains.includes(domain)) {
      setContactErrorMessage(CONTACT_FORM_CONFIG.errorMessages.emailFakeDomain);
      setContactStatus("error");
      emailInputRef.current?.focus();
      return;
    }

    if (!trimmedMessage) {
      setContactErrorMessage(CONTACT_FORM_CONFIG.errorMessages.messageRequired);
      setContactStatus("error");
      messageInputRef.current?.focus();
      return;
    }

    setContactStatus("sending");
    setContactErrorMessage(null);

    // Call onSendStart hooks and dispatch event
    if (typeof window !== "undefined") {
      if (process.env.NEXT_PUBLIC_E2E) {
        if (process.env.NEXT_PUBLIC_E2E) (window as unknown as { __onContactSendStart?: () => void }).__onContactSendStart?.();
      }
      window.dispatchEvent(new CustomEvent("contact-send-status", { detail: { status: "sending" } }));
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: contactData.subject.trim() || "Comms Tower Dispatch",
          message: trimmedMessage,
        }),
      });

      const result = await response.json().catch(() => null);

      if (response.ok && (result?.success || (response.status >= 200 && response.status < 300))) {
        // Never fake success: "sent" only after a confirmed 2xx
        setContactStatus("sent");
        if (typeof window !== "undefined") {
          if (process.env.NEXT_PUBLIC_E2E) {
            if (process.env.NEXT_PUBLIC_E2E) (window as unknown as { __onContactSendSuccess?: (data?: unknown) => void }).__onContactSendSuccess?.(result);
          }
          window.dispatchEvent(new CustomEvent("contact-send-status", { detail: { status: "sent" } }));
        }
      } else {
        const errorMsg = result?.error || CONTACT_FORM_CONFIG.errorMessages.genericError;
        setContactErrorMessage(errorMsg);
        setContactStatus("error");
        if (typeof window !== "undefined") {
          if (process.env.NEXT_PUBLIC_E2E) {
            if (process.env.NEXT_PUBLIC_E2E) (window as unknown as { __onContactSendError?: (err?: unknown) => void }).__onContactSendError?.(errorMsg);
          }
          window.dispatchEvent(new CustomEvent("contact-send-status", { detail: { status: "error" } }));
        }
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : CONTACT_FORM_CONFIG.errorMessages.genericError;
      setContactErrorMessage(errorMsg);
      setContactStatus("error");
      if (typeof window !== "undefined") {
        if (process.env.NEXT_PUBLIC_E2E) {
          if (process.env.NEXT_PUBLIC_E2E) (window as unknown as { __onContactSendError?: (err?: unknown) => void }).__onContactSendError?.(errorMsg);
        }
        window.dispatchEvent(new CustomEvent("contact-send-status", { detail: { status: "error" } }));
      }
    }
  }, [contactStatus, contactData]);

  // Key event helpers for inputs and textarea
  const handleSingleLineKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || (e as unknown as { isComposing?: boolean }).isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (contactStatus !== "sending") {
        handleContactSubmit();
      }
    }
  };

  const handleMessageKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || (e as unknown as { isComposing?: boolean }).isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (contactStatus !== "sending") {
        handleContactSubmit();
      }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (contactStatus !== "sending") {
        handleContactSubmit();
      }
      return;
    }
    // Shift+Enter inserts newline normally
  };

  // Expose state and controls for test automation and diagnostics (E2E only)
  useEffect(() => {
    if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
      (window as unknown as { __contactPostboxState?: unknown }).__contactPostboxState = {
        isOpen,
        status: contactStatus,
        data: contactData,
        errorMessage: contactErrorMessage,
      };
      (window as unknown as { __setContactFormData?: (data: Partial<ContactFormData>) => void }).__setContactFormData = (data) => {
        setContactData((prev) => ({ ...prev, ...(data as Record<string, string>) }));
      };
      (window as unknown as { __triggerContactSend?: () => void }).__triggerContactSend = () => {
        handleContactSubmit();
      };
    }
  }, [isOpen, contactStatus, contactData, contactErrorMessage, handleContactSubmit]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName?.toLowerCase();
      const isInput = tag === "input" || tag === "textarea" || activeEl?.isContentEditable;

      if (e.key === "Escape" || e.code === "Escape") {
        // Esc closes only when not sending or sent
        if (target?.type === "postbox" && (contactStatus === "sending" || contactStatus === "sent")) {
          e.preventDefault();
          return;
        }
        // If an inner easter egg modal is active, let it handle Escape
        if (typeof document !== "undefined" && document.querySelector('[data-easter-egg-modal="true"]')) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        onClose("esc");
        return;
      }

      // If user is typing in search input, do not consume text keys
      if (isInput) return;

      // Close with E or Space key if not in an arcade game cabinet
      if (target?.type !== "cabinet") {
        if (target?.type === "postbox" && (contactStatus === "sending" || contactStatus === "sent")) {
          return;
        }
        if (e.code === "KeyE" || e.key === "e" || e.key === "E" || e.code === "Space") {
          e.preventDefault();
          e.stopPropagation();
          onClose("gesture");
          return;
        }

        if (e.code === "ArrowDown" || e.key === "ArrowDown") {
          if (scrollRef.current) {
            e.preventDefault();
            scrollRef.current.scrollTop += 120;
          }
          return;
        }

        if (e.code === "ArrowUp" || e.key === "ArrowUp") {
          if (scrollRef.current) {
            e.preventDefault();
            scrollRef.current.scrollTop -= 120;
          }
          return;
        }

        if (e.code === "PageDown" || e.key === "PageDown") {
          if (scrollRef.current) {
            e.preventDefault();
            scrollRef.current.scrollTop += 350;
          }
          return;
        }

        if (e.code === "PageUp" || e.key === "PageUp") {
          if (scrollRef.current) {
            e.preventDefault();
            scrollRef.current.scrollTop -= 350;
          }
          return;
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, target, onClose, contactStatus]);

  if (
    !target ||
    target.type === "sign" ||
    target.type === "kiosk" ||
    target.type === "skill-wall" ||
    target.type === "forge" ||
    target.type === "skills-console" ||
    target.type === "station"
  ) {
    return null;
  }

  const isPostbox = target.type === "postbox";
  const isCabinet = target.type === "cabinet";
  const isConsole = target.type === "console";
  const isInterest = target.type === "interest";
  const podData = !isPostbox && !isCabinet && !isConsole && !isInterest ? resolvePodDetails(target.id, content) : null;

  const cabinetTitle =
    target.id === "mario-run"
      ? ARCADE_TITLES.mario
      : target.id === "space-invaders"
      ? ARCADE_TITLES.invaders
      : target.id === "tetris-matrix"
      ? ARCADE_TITLES.matrix
      : target.name;

  const controlsHint =
    target.id === "mario-run"
      ? "Space / ↑: Jump | P: Pause"
      : target.id === "space-invaders"
      ? "← / →: Move | Space: Fire | P: Pause"
      : "← / →: Move | ↑: Rotate | ↓: Soft Drop | Space: Hard Drop | P: Pause";

  const allRepoItems = [...content.products, ...content.projects];
  const repoPageSize = 8;
  const totalRepoPages = Math.max(1, Math.ceil(allRepoItems.length / repoPageSize));
  const currentRepoItems = allRepoItems.slice(
    consolePage * repoPageSize,
    (consolePage + 1) * repoPageSize
  );

  // Dedicated Full-Window Game Modal for Arcade Cabinets (Rule 1 & 2: GameWindow)
  if (isCabinet) {
    if (!isOpen) return null;
    return (
      <AnimatePresence>
        {target.id === "mario-run" && <MarioRunner onClose={() => onClose("gesture")} />}
        {target.id === "space-invaders" && <SpaceInvadersDX onClose={() => onClose("gesture")} />}
        {target.id === "tetris-matrix" && <BlockMatrix onClose={() => onClose("gesture")} />}
      </AnimatePresence>
    );
  }


  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 select-none font-sans pointer-events-auto backdrop-blur-md bg-black/85"
        >
          {/* Main Modal Card: Compact panel cap max min(720px, 90vw) by 70vh */}
          <motion.div
            role="dialog"
            data-panel="true"
            aria-modal="true"
            aria-label={target.name}
            initial={{ scale: 0.95, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(12, 16, 28, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #ffffff)",
              boxShadow: "0 0 50px rgba(0, 0, 0, 0.95), 0 0 25px rgba(34, 211, 238, 0.15)",
            }}
            data-testid={isPostbox ? "postbox-modal-card" : "interaction-modal-card"}
            className={
              isPostbox
                ? "relative w-[min(700px,92vw)] max-h-[min(620px,88vh)] rounded-2xl border-2 p-0 flex flex-col overflow-hidden text-left"
                : "relative w-[min(720px,90vw)] max-h-[70vh] rounded-2xl border-2 p-4 sm:p-5 flex flex-col gap-2.5 sm:gap-3 overflow-hidden text-left"
            }
          >
            {/* Header: Panel title capped at 24px */}
            <div
              className={`flex items-center justify-between gap-3 border-b border-[var(--world-ui-border,#263349)] shrink-0 ${
                isPostbox ? "px-4 sm:px-5 py-3" : "pb-2.5"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                    isPostbox
                      ? "bg-sky-950/80 border-sky-400 text-sky-400"
                      : isCabinet
                      ? "bg-cyan-950/80 border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]"
                      : isConsole
                      ? "bg-amber-950/80 border-amber-500 text-amber-400"
                      : isInterest
                      ? "bg-emerald-950/80 border-emerald-500 text-emerald-400"
                      : "bg-emerald-950/80 border-emerald-500 text-emerald-400"
                  }`}
                >
                  {isPostbox ? (
                    <Mail className="w-5 h-5" />
                  ) : isCabinet ? (
                    <Gamepad2 className="w-5 h-5" />
                  ) : isConsole ? (
                    <Terminal className="w-5 h-5" />
                  ) : isInterest ? (
                    target.icon === "Dog" ? (
                      <Dog className="w-5 h-5" />
                    ) : target.icon === "Target" ? (
                      <TargetIcon className="w-5 h-5" />
                    ) : target.icon === "Gamepad2" ? (
                      <Gamepad2 className="w-5 h-5" />
                    ) : target.icon === "Sparkles" ? (
                      <Sparkles className="w-5 h-5" />
                    ) : target.icon === "Waves" ? (
                      <Waves className="w-5 h-5" />
                    ) : target.icon === "Shield" ? (
                      <Shield className="w-5 h-5" />
                    ) : (
                      <Compass className="w-5 h-5" />
                    )
                  ) : (
                    <Shield className="w-5 h-5" />
                  )}
                </div>
                {isPostbox ? (
                  <h3 className="text-[12px] sm:text-[14px] font-heading tracking-wider uppercase font-bold text-[var(--world-ui-text,#ffffff)] leading-none whitespace-nowrap">
                    {CONTACT_FORM_CONFIG.title}
                  </h3>
                ) : (
                  <div className="flex flex-col">
                    <span className="text-[14px] uppercase tracking-wider font-bold text-[var(--world-ui-accent,#22d3ee)] font-sans leading-tight">
                      {isCabinet
                        ? "ARCADE SECTOR // RETRO CABINET"
                        : isConsole
                        ? "DISTRICT CONSOLE // REPOSITORY CATALOG"
                        : isInterest
                        ? "GREEN VALLEY // PERSONAL INTEREST"
                        : "PROJECT POD // SECURITY DOSSIER"}
                    </span>
                    <h3 className="text-[20px] sm:text-[22px] max-w-full font-heading tracking-wide uppercase font-black text-[var(--world-ui-text,#ffffff)] leading-tight">
                      {isCabinet
                        ? cabinetTitle
                        : target.name}
                    </h3>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  if (isPostbox && (contactStatus === "sending" || contactStatus === "sent")) return;
                  onClose("gesture");
                }}
                disabled={isPostbox && (contactStatus === "sending" || contactStatus === "sent")}
                aria-label="Close dialog"
                className="p-1.5 rounded-xl border border-[var(--world-ui-border,#263349)] hover:bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-muted,#cbd5e1)] hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isPostbox ? (
              <form
                onSubmit={handleContactSubmit}
                noValidate
                className="flex flex-col flex-1 min-h-0 overflow-hidden"
              >
                {/* Scrollable Body */}
                <div
                  ref={scrollRef}
                  data-panel-scroll="true"
                  data-testid="postbox-modal-body"
                  onWheel={(e) => e.stopPropagation()}
                  className="flex-1 overflow-y-auto px-4 sm:px-5 py-3.5 flex flex-col gap-2.5 text-[15px] leading-[1.4] text-white font-sans"
                >
                  {contactStatus === "sent" ? (
                    <div
                      data-testid="postbox-success-banner"
                      className="flex flex-col items-center justify-center py-8 px-4 text-center gap-3 bg-[var(--world-ui-surface,#131c2e)] rounded-xl border border-[var(--world-ui-border,#263349)] my-auto"
                    >
                      <div className="w-12 h-12 rounded-full bg-emerald-950/80 border border-emerald-400 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h4 className="text-[20px] font-bold text-white uppercase tracking-wide">
                        {CONTACT_FORM_CONFIG.sentTitle}
                      </h4>
                      <p className="text-[15px] text-slate-300 max-w-md">
                        {CONTACT_FORM_CONFIG.sentMessage}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Honeypot field (hidden from real users) */}
                      <div className="hidden" aria-hidden="true">
                        <input
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          name={CONTACT_FORM_CONFIG.honeypotFieldName}
                          value={contactData[CONTACT_FORM_CONFIG.honeypotFieldName as keyof typeof contactData] || ""}
                          onChange={(e) =>
                            setContactData((prev) => ({
                              ...prev,
                              [CONTACT_FORM_CONFIG.honeypotFieldName]: e.target.value,
                            }))
                          }
                        />
                      </div>

                      {/* Error Banner with Retry */}
                      {contactStatus === "error" && contactErrorMessage && (
                        <div
                          role="alert"
                          data-testid="postbox-error-banner"
                          className="p-2.5 rounded-xl bg-red-950/80 border border-red-500/60 flex items-center justify-between gap-3 text-red-200 text-[14px]"
                        >
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                            <span>{contactErrorMessage}</span>
                          </div>
                          <button
                            type="button"
                            data-testid="postbox-retry-btn"
                            onClick={() => {
                              setContactStatus("idle");
                              setContactErrorMessage(null);
                            }}
                            className="text-[14px] font-bold text-red-300 hover:text-white underline cursor-pointer shrink-0"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      {/* Grid for Name & Email */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="postbox-contact-name"
                            className="text-[14px] font-bold text-slate-300 flex items-center justify-between"
                          >
                            <span>{CONTACT_FORM_CONFIG.fields.name.label} *</span>
                            <span className="text-slate-500 text-[13px] font-normal">
                              {contactData.name.length}/{CONTACT_FORM_CONFIG.fields.name.maxLength}
                            </span>
                          </label>
                          <input
                            ref={nameInputRef}
                            id="postbox-contact-name"
                            name="name"
                            type="text"
                            required
                            disabled={contactStatus === "sending"}
                            maxLength={CONTACT_FORM_CONFIG.fields.name.maxLength}
                            placeholder={CONTACT_FORM_CONFIG.fields.name.placeholder}
                            value={contactData.name}
                            onChange={(e) =>
                              setContactData((prev) => ({ ...prev, name: e.target.value }))
                            }
                            onKeyDown={handleSingleLineKeyDown}
                            className="w-full text-[15px] px-3 py-1.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-colors disabled:opacity-50"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="postbox-contact-email"
                            className="text-[14px] font-bold text-slate-300 flex items-center justify-between"
                          >
                            <span>{CONTACT_FORM_CONFIG.fields.email.label} *</span>
                            <span className="text-slate-500 text-[13px] font-normal">
                              {contactData.email.length}/{CONTACT_FORM_CONFIG.fields.email.maxLength}
                            </span>
                          </label>
                          <input
                            ref={emailInputRef}
                            id="postbox-contact-email"
                            name="email"
                            type="email"
                            required
                            disabled={contactStatus === "sending"}
                            maxLength={CONTACT_FORM_CONFIG.fields.email.maxLength}
                            placeholder={CONTACT_FORM_CONFIG.fields.email.placeholder}
                            value={contactData.email}
                            onChange={(e) =>
                              setContactData((prev) => ({ ...prev, email: e.target.value }))
                            }
                            onKeyDown={handleSingleLineKeyDown}
                            className="w-full text-[15px] px-3 py-1.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-colors disabled:opacity-50"
                          />
                        </div>
                      </div>

                      {/* Subject */}
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="postbox-contact-subject"
                          className="text-[14px] font-bold text-slate-300 flex items-center justify-between"
                        >
                          <span>{CONTACT_FORM_CONFIG.fields.subject.label}</span>
                          <span className="text-slate-500 text-[13px] font-normal">
                            {contactData.subject.length}/{CONTACT_FORM_CONFIG.fields.subject.maxLength}
                          </span>
                        </label>
                        <input
                          ref={subjectInputRef}
                          id="postbox-contact-subject"
                          name="subject"
                          type="text"
                          disabled={contactStatus === "sending"}
                          maxLength={CONTACT_FORM_CONFIG.fields.subject.maxLength}
                          placeholder={CONTACT_FORM_CONFIG.fields.subject.placeholder}
                          value={contactData.subject}
                          onChange={(e) =>
                            setContactData((prev) => ({ ...prev, subject: e.target.value }))
                          }
                          onKeyDown={handleSingleLineKeyDown}
                          className="w-full text-[15px] px-3 py-1.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-colors disabled:opacity-50"
                        />
                      </div>

                      {/* Message Content */}
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="postbox-contact-message"
                          className="text-[14px] font-bold text-slate-300 flex items-center justify-between"
                        >
                          <span>{CONTACT_FORM_CONFIG.fields.message.label} *</span>
                          <span className="text-slate-500 text-[13px] font-normal">
                            {contactData.message.length}/{CONTACT_FORM_CONFIG.fields.message.maxLength}
                          </span>
                        </label>
                        <textarea
                          ref={messageInputRef}
                          id="postbox-contact-message"
                          name="message"
                          required
                          rows={3}
                          disabled={contactStatus === "sending"}
                          maxLength={CONTACT_FORM_CONFIG.fields.message.maxLength}
                          placeholder={CONTACT_FORM_CONFIG.fields.message.placeholder}
                          value={contactData.message}
                          onChange={(e) =>
                            setContactData((prev) => ({ ...prev, message: e.target.value }))
                          }
                          onKeyDown={handleMessageKeyDown}
                          className="w-full text-[15px] px-3 py-1.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-colors disabled:opacity-50 resize-y min-h-[72px]"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* STICKY FOOTER */}
                <div
                  data-testid="postbox-sticky-footer"
                  className="shrink-0 sticky bottom-0 z-10 px-4 sm:px-5 py-2.5 border-t border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-bg,rgba(12,16,28,0.98))] backdrop-blur-md flex items-center justify-between gap-3 flex-wrap"
                >
                  <span className="text-[13px] sm:text-[14px] text-[var(--world-ui-muted,#cbd5e1)] font-sans">
                    Enter to send — Shift+Enter for a new line
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="postbox-close-btn"
                      onClick={() => {
                        if (contactStatus !== "sending" && contactStatus !== "sent") {
                          onClose("gesture");
                        }
                      }}
                      disabled={contactStatus === "sending" || contactStatus === "sent"}
                      className="h-9 px-3.5 rounded-xl border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] hover:bg-slate-800 text-[var(--world-ui-text,#ffffff)] text-[14px] font-bold transition-all disabled:opacity-40 cursor-pointer"
                    >
                      Close (Esc)
                    </button>
                    <button
                      type="submit"
                      data-testid="postbox-submit-btn"
                      disabled={contactStatus === "sending" || contactStatus === "sent"}
                      className="h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-[0.98] text-white font-bold text-[14px] flex items-center justify-center gap-1.5 shadow-md shadow-sky-950/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {contactStatus === "sending"
                          ? CONTACT_FORM_CONFIG.submittingText
                          : CONTACT_FORM_CONFIG.submitButtonText}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <>
                {/* Body Content (Compact Mode: Body 15px, line-height 1.45, w-full, internal scroll) */}
                <div
                  ref={scrollRef}
                  data-panel-scroll="true"
                  onWheel={(e) => e.stopPropagation()}
                  className="flex flex-col gap-3 text-[15px] leading-[1.45] w-full text-[var(--world-ui-text,#ffffff)] font-sans max-h-[calc(70vh-140px)] overflow-y-auto overscroll-contain pr-1"
                >
                  {isCabinet ? (
                <>
                  {target.id === "mario-run" && <MarioRunner />}
                  {target.id === "space-invaders" && <SpaceInvadersDX />}
                  {target.id === "tetris-matrix" && <BlockMatrix />}

                  {/* Controls & Classic Link */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--world-ui-border,#263349)] text-[14px]">
                    <span className="text-[var(--world-ui-muted,#cbd5e1)] font-sans">
                      Controls: <span className="text-[var(--world-ui-accent,#22d3ee)] font-bold">{controlsHint}</span>
                    </span>
                    <Link
                      href={`${ROUTES.classic}#games`}
                      className="text-[var(--world-ui-accent,#22d3ee)] hover:underline font-bold transition-colors font-sans"
                    >
                      Open in classic site →
                    </Link>
                  </div>
                </>
              ) : isConsole ? (
                /* Paginated Console Repository Browser */
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[14px]">
                    <span className="text-[var(--world-ui-muted,#cbd5e1)] font-medium">
                      Showing Page {consolePage + 1} of {totalRepoPages} ({allRepoItems.length} Total Repositories)
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setConsolePage((p) => Math.max(0, p - 1))}
                        disabled={consolePage === 0}
                        className="p-1 px-2.5 rounded-lg border border-[var(--world-ui-border,#263349)] disabled:opacity-30 hover:bg-[var(--world-ui-bg,#0b1220)] transition-colors cursor-pointer text-[14px]"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setConsolePage((p) => Math.min(totalRepoPages - 1, p + 1))}
                        disabled={consolePage >= totalRepoPages - 1}
                        className="p-1 px-2.5 rounded-lg border border-[var(--world-ui-border,#263349)] disabled:opacity-30 hover:bg-[var(--world-ui-bg,#0b1220)] transition-colors cursor-pointer text-[14px]"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {currentRepoItems.map((item) => {
                      const isProduct = "type" in item;
                      const subtitle = isProduct ? item.type : item.subtitle;
                      const desc = isProduct ? item.description : item.description.join(" ");
                      const url = isProduct ? item.url : undefined;
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[15px] text-[var(--world-ui-text,#ffffff)]">{item.name}</span>
                            <span className="text-[14px] px-2 py-0.5 rounded bg-[var(--world-ui-bg,#0b1220)] text-[var(--world-ui-accent,#22d3ee)] border border-[var(--world-ui-border,#263349)] font-medium">
                              {subtitle}
                            </span>
                          </div>
                          <p className="text-[14px] sm:text-[15px] leading-[1.45] text-[var(--world-ui-muted,#cbd5e1)]">{desc}</p>
                          {url && (
                            <div className="pt-0.5">
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[14px] text-[var(--world-ui-accent,#22d3ee)] hover:underline font-bold"
                              >
                                <span>Source Link</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-1.5 border-t border-[var(--world-ui-border,#263349)] flex items-center justify-between text-[14px]">
                    <span className="text-[var(--world-ui-muted,#cbd5e1)]">
                      Archive Matrix // Central Artifact Catalog
                    </span>
                    <Link
                      href={`${ROUTES.classic}#products`}
                      className="text-[var(--world-ui-accent,#22d3ee)] hover:underline font-bold transition-colors"
                    >
                      View on classic site →
                    </Link>
                  </div>
                </div>
              ) : isInterest ? (
                /* Compact Read-Only Personal Interest Panel */
                <div className="flex flex-col gap-3">
                  <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)]">
                    <p className="text-[15px] leading-[1.6] text-[var(--world-ui-text,#ffffff)] font-sans">
                      {target.description || "Scenic observation point nestled along the Green Valley trail network."}
                    </p>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[14px]">
                    <span className="text-[var(--world-ui-muted,#cbd5e1)] font-sans">
                      DISTRICT: <span className="text-emerald-400 font-bold">GREEN VALLEY</span>
                    </span>
                    <span className="text-[var(--world-ui-muted,#cbd5e1)] font-sans">
                      OUTLET: <span className="font-mono text-emerald-400 font-bold">{target.name}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {/* Real Project Pod Content */}
                  <p className="text-[15px] leading-[1.45] max-w-[68ch] text-[var(--world-ui-text,#ffffff)]">
                    {podData?.summary || "Enterprise security validation and compliance architecture."}
                  </p>

                  <div className="flex flex-col gap-2 p-3 sm:p-3.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[14px] sm:text-[15px]">
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted,#cbd5e1)] font-medium">ORGANIZATION:</span>
                      <span className="font-bold text-[var(--world-ui-text,#ffffff)]">
                        {podData?.organization || "Electronic Arts"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--world-ui-muted,#cbd5e1)] font-medium">ENGINEERING ROLE:</span>
                      <span className="font-bold text-[var(--world-ui-accent,#22d3ee)]">
                        {podData?.role || "QA Engineer"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {podData?.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-md text-[14px] bg-[var(--world-ui-bg,#0b1220)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-text,#ffffff)] font-medium font-sans"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {podData && (
                    <div className="flex items-center justify-between pt-1">
                      <Link
                        href={podData.linkHref}
                        className="inline-flex items-center gap-2 h-[38px] min-h-[38px] px-4 rounded-xl text-[14px] font-bold text-[var(--world-ui-bg,#0b1220)] bg-[var(--world-ui-accent,#22d3ee)] hover:brightness-110 transition-all active:scale-95 cursor-pointer shadow-md font-sans"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{podData.linkText}</span>
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Status & Close Hint for Non-Postbox Dialogs */}
            <div className="flex items-center justify-between pt-2 border-t border-[var(--world-ui-border,#263349)] text-[14px] text-[var(--world-ui-muted,#cbd5e1)] shrink-0 font-sans">
              <span>ACTIVE SESSION // SURYA CN 3D</span>
              <span className="px-3 py-1 rounded-lg bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-text,#ffffff)] font-bold border border-[var(--world-ui-border,#263349)]">
                {isCabinet
                  ? "[ESC / E] CLOSE"
                  : "[E] CLOSE • [↑/↓/WHEEL] SCROLL"}
              </span>
            </div>
          </>
        )}
      </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
