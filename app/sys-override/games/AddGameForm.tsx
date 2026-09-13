"use client";

import { useState } from "react";
import { addGame } from "@/app/actions/games";
import StarRating from "@/components/ui/StarRating";

export default function AddGameForm() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");
  
  const [gameName, setGameName] = useState("");
  const [rating, setRating] = useState<number>(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);
    setError("");

    try {
      const formData = new FormData(e.currentTarget);
      await addGame(formData);
      (e.target as HTMLFormElement).reset();
      setGameName("");
      setRating(0);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-6 p-8 border-4 border-[var(--border)] bg-[var(--bg-secondary)] shadow-pixel ${isPending ? "opacity-50" : ""}`}>
      <h2 className="font-heading text-xl text-[var(--accent-yellow)]">Add New Game</h2>
      
      {error && <p className="text-red-500 font-mono text-sm">{error}</p>}

      <div className="flex flex-col gap-2">
        <label className="text-xs font-mono uppercase text-[var(--text-secondary)]">Game Name</label>
        <input 
          name="name" 
          type="text" 
          required 
          value={gameName}
          onChange={(e) => setGameName(e.target.value)}
          className="w-full bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-2 font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-cyan)] transition-colors" 
          placeholder="e.g. Cyberpunk 2077"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-mono uppercase text-[var(--text-secondary)]">Cover Image</label>
        <input name="coverImage" type="file" accept="image/*" required className="font-mono text-sm" />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-mono uppercase text-[var(--text-secondary)]">Status</label>
        <select name="status" required className="bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-2 font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-cyan)] appearance-none">
          <option value="wishlist">In Wishlist</option>
          <option value="playing">Currently Playing</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-mono uppercase text-[var(--text-secondary)]">Notes (Optional)</label>
        <textarea 
          name="notes" 
          rows={3}
          placeholder="Personal review, thoughts..."
          className="bg-[var(--bg-primary)] border-2 border-[var(--border)] px-4 py-2 font-mono text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-cyan)] resize-y" 
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-mono uppercase text-[var(--text-secondary)]">Rating (Optional)</label>
        <StarRating value={rating} onChange={setRating} />
        <input type="hidden" name="rating" value={rating || ""} />
      </div>

      <button 
        type="submit" 
        disabled={isPending}
        className="py-3 mt-4 bg-[var(--accent-cyan)] text-black font-heading font-bold uppercase hover:bg-white transition-colors disabled:opacity-50"
      >
        {isPending ? "UPLOADING..." : "SAVE ENTRY"}
      </button>
    </form>
  );
}
