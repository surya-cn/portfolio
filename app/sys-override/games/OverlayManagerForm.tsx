"use client";

import { uploadOverlay } from "@/app/actions/games";
import { useState, useTransition } from "react";

export default function OverlayManagerForm() {
  const [isPending, startTransition] = useTransition();
  const statuses = [
    { id: "completed", label: "Completed" },
    { id: "playing", label: "Currently Playing" },
    { id: "wishlist", label: "In Wishlist" },
  ];

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>, statusId: string) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const file = formData.get("overlay") as File;
    if (!file || file.size === 0) return;

    startTransition(async () => {
      try {
        await uploadOverlay(statusId, file);
        alert(`Successfully updated overlay for ${statusId}`);
        (e.target as HTMLFormElement).reset();
      } catch (err) {
        alert("Failed to upload overlay");
      }
    });
  };

  return (
    <div className="bg-[var(--bg-secondary)] border-4 border-[var(--border)] p-6 shadow-pixel flex flex-col gap-6 mt-12">
      <div>
        <h2 className="font-heading text-xl text-[var(--accent-purple)]">Status Overlays</h2>
        <p className="font-mono text-xs text-[var(--text-secondary)] mt-1">Upload replacement PNG stamps to apply globally across all game cards.</p>
      </div>
      
      <div className="flex flex-col gap-4">
        {statuses.map(status => (
          <form key={status.id} onSubmit={(e) => handleUpload(e, status.id)} className="flex flex-col gap-2 p-3 border border-[var(--border)] bg-[var(--bg-primary)]">
            <label className="text-xs font-mono uppercase text-[var(--text-secondary)]">{status.label}</label>
            <div className="flex gap-2 items-center">
              <input name="overlay" type="file" accept="image/png" required className="font-mono text-xs flex-grow" />
              <button 
                type="submit" 
                disabled={isPending}
                className="px-3 py-1 bg-[var(--accent-purple)] text-white font-mono text-xs uppercase hover:opacity-80 transition-opacity disabled:opacity-50 whitespace-nowrap"
              >
                Upload
              </button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}
