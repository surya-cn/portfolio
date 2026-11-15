"use client";

import React from "react";
import { PetContent } from "@/lib/types";
import { PET_MEADOW_CONTENT } from "@/lib/content/pets";

export interface PetMeadowHUDProps {
  aimedPet: PetContent | null;
  distanceToPet: number;
  toastMessage: string | null;
}

export default function PetMeadowHUD({
  aimedPet,
  distanceToPet,
  toastMessage,
}: PetMeadowHUDProps) {
  // If no aimed pet in range and no active toast, render nothing
  if (!aimedPet && !toastMessage) {
    return null;
  }

  const { petPromptPrefix } = PET_MEADOW_CONTENT;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-8 z-40 flex flex-col items-center justify-end px-4 select-none animate-in fade-in slide-in-from-bottom-2 duration-150"
      aria-live="polite"
    >
      {/* Toast Notification (when petted) */}
      {toastMessage && (
        <div className="mb-3 flex items-center gap-2 rounded-full border border-pink-500/50 bg-slate-950/95 px-4 py-2 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
          <span className="text-pink-400">💕</span>
          <span className="text-sm font-medium text-pink-200">{toastMessage}</span>
        </div>
      )}

      {/* Aimed Pet Interaction Card */}
      {aimedPet && distanceToPet <= 3.2 && (
        <div className="w-full max-w-md rounded-xl border border-slate-700/80 bg-slate-950/90 p-3.5 shadow-2xl backdrop-blur-md">
          {/* Header: Pet Name, Kind Badge & Breed */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold tracking-wide text-slate-100">
                {aimedPet.name}
              </span>
              <span
                className={`rounded border px-2.5 py-0.5 text-[14px] font-mono uppercase tracking-wider ${
                  aimedPet.kind === "dog"
                    ? "text-amber-300 border-amber-500/40 bg-amber-950/40"
                    : "text-purple-300 border-purple-500/40 bg-purple-950/40"
                }`}
              >
                {aimedPet.kind}
              </span>
            </div>

            {aimedPet.breed && (
              <span className="text-[14px] text-slate-400 italic">
                {aimedPet.breed}
              </span>
            )}
          </div>

          {/* Action Prompt */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] text-slate-200">
              <kbd className="rounded border border-emerald-500/60 bg-emerald-950/80 px-2.5 py-0.5 font-mono text-[14px] font-bold text-emerald-300 shadow-sm">
                E
              </kbd>
              <span className="font-medium text-emerald-400 text-[14px]">
                {petPromptPrefix} {aimedPet.name}
              </span>
            </div>

            <span className="text-[14px] font-mono text-slate-400">
              {distanceToPet.toFixed(1)}m away
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
