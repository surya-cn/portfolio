"use client";

import { Game, GameStatus, updateGameStatus, deleteGame, updateGame } from "@/app/actions/games";
import { useState, useTransition } from "react";
import Image from "next/image";
import StarRating from "@/components/ui/StarRating";

export default function GameAdminCard({ game }: { game: Game }) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [rating, setRating] = useState<number>(game.rating || 0);

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value as GameStatus;
    startTransition(() => {
      updateGameStatus(game.id, newStatus);
    });
  };

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete ${game.name}?`)) {
      startTransition(() => {
        deleteGame(game.id, game.cover_image_url);
      });
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.append("id", game.id);
    formData.append("oldImageUrl", game.cover_image_url);
    
    startTransition(async () => {
      try {
        await updateGame(formData);
        setIsEditing(false);
      } catch (err) {
        alert("Failed to update game");
      }
    });
  };

  if (isEditing) {
    return (
      <form onSubmit={handleEditSubmit} className={`flex flex-col gap-3 p-4 border-2 border-[var(--accent-cyan)] bg-[var(--bg-secondary)] ${isPending ? 'opacity-50' : ''}`}>
        <input name="name" defaultValue={game.name} required className="bg-[var(--bg-primary)] border border-[var(--border)] px-2 py-1 font-mono text-sm" placeholder="Name" />
        <input name="genre" defaultValue={game.genre} required className="bg-[var(--bg-primary)] border border-[var(--border)] px-2 py-1 font-mono text-sm" placeholder="Genre" />
        <select name="status" defaultValue={game.status} required className="bg-[var(--bg-primary)] border border-[var(--border)] px-2 py-1 font-mono text-sm">
          <option value="wishlist">Wishlist</option>
          <option value="playing">Playing</option>
          <option value="completed">Completed</option>
        </select>
        <textarea name="notes" defaultValue={game.notes || ""} rows={3} placeholder="Notes / Review (Optional)" className="bg-[var(--bg-primary)] border border-[var(--border)] px-2 py-1 font-mono text-xs resize-y" />
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-mono text-[var(--text-secondary)] uppercase">Rating (Optional)</label>
          <StarRating value={rating} onChange={setRating} />
          <input type="hidden" name="rating" value={rating || ""} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-mono text-[var(--text-secondary)] uppercase">Replace Cover (Optional)</label>
          <input name="coverImage" type="file" accept="image/*" className="font-mono text-xs" />
        </div>
        <div className="flex gap-2 justify-end mt-2">
          <button type="button" onClick={() => setIsEditing(false)} className="px-3 py-1 text-xs font-mono border border-[var(--border)] hover:bg-[var(--bg-primary)]">Cancel</button>
          <button type="submit" disabled={isPending} className="px-3 py-1 text-xs font-mono bg-[var(--accent-cyan)] text-black font-bold">Save</button>
        </div>
      </form>
    );
  }

  return (
    <div className={`flex gap-4 p-4 border-2 border-[var(--border)] bg-[var(--bg-primary)] ${isPending ? 'opacity-50' : ''}`}>
      <div className="relative w-24 h-32 flex-shrink-0 bg-black">
        <Image src={game.cover_image_url} alt={game.name} fill className="object-cover" />
      </div>
      
      <div className="flex flex-col flex-grow gap-2 justify-between py-1">
        <div>
          <h3 className="font-heading text-sm text-[var(--text-primary)]">{game.name}</h3>
          <p className="font-mono text-xs text-[var(--text-secondary)] mt-1 uppercase">{game.genre}</p>
        </div>

        <div className="flex flex-wrap gap-4 items-end justify-between">
          <select 
            value={game.status} 
            onChange={handleStatusChange}
            disabled={isPending}
            className="bg-[var(--bg-secondary)] border border-[var(--border)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]"
          >
            <option value="wishlist">Wishlist</option>
            <option value="playing">Playing</option>
            <option value="completed">Completed</option>
          </select>

          <div className="flex gap-3">
            <button 
              onClick={() => setIsEditing(true)}
              disabled={isPending}
              className="text-xs font-mono text-[var(--accent-cyan)] hover:text-white underline decoration-dotted underline-offset-4"
            >
              Edit
            </button>
            <button 
              onClick={handleDelete}
              disabled={isPending}
              className="text-xs font-mono text-red-500 hover:text-red-400 underline decoration-dotted underline-offset-4"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
