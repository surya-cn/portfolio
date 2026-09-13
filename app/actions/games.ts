"use server";

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { revalidatePath } from "next/cache";

export type GameStatus = "completed" | "playing" | "wishlist";

export interface Game {
  id: string;
  name: string;
  cover_image_url: string;
  genre: string;
  status: GameStatus;
  notes?: string;
  rating?: number;
  created_at: string;
}

// Ensure the user is an admin
async function ensureAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Unauthorized");
  }
}

export async function getGames() {
  const { data, error } = await supabaseAdmin
    .from("games")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching games:", error);
    return [];
  }

  return data as Game[];
}

export async function fetchGameMetadata(query: string) {
  await ensureAdmin();
  
  const apiKey = process.env.RAWG_API_KEY;
  if (!apiKey) {
    throw new Error("RAWG API key is not configured in environment variables.");
  }

  const res = await fetch(
    `https://api.rawg.io/api/games?search=${encodeURIComponent(query)}&key=${apiKey}&page_size=1`
  );

  if (!res.ok) {
    throw new Error("Failed to fetch data from RAWG");
  }

  const data = await res.json();
  if (data.results && data.results.length > 0) {
    const game = data.results[0];
    const genres = game.genres.map((g: { name: string }) => g.name).join(", ");
    return { genre: genres };
  }

  throw new Error("No game found with that name.");
}

export async function addGame(formData: FormData) {
  await ensureAdmin();

  const name = formData.get("name") as string;
  const genre = formData.get("genre") as string;
  const status = formData.get("status") as GameStatus;
  const file = formData.get("coverImage") as File;
  const notes = formData.get("notes") as string | null;
  const ratingRaw = formData.get("rating") as string | null;
  const rating = ratingRaw ? parseFloat(ratingRaw) : null;

  if (!name || !genre || !status || !file) {
    throw new Error("Missing required fields");
  }

  // Generate unique filename
  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;

  // 1. Upload image to Storage
  const { error: uploadError } = await supabaseAdmin
    .storage
    .from("game-covers")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    console.error("Upload error:", uploadError);
    throw new Error("Failed to upload image");
  }

  // 2. Get public URL
  const { data: publicUrlData } = supabaseAdmin.storage.from("game-covers").getPublicUrl(fileName);
  const cover_image_url = publicUrlData.publicUrl;

  // 3. Insert record into Database
  const { error: dbError } = await supabaseAdmin
    .from("games")
    .insert([{ 
      name, 
      genre, 
      status, 
      cover_image_url,
      notes,
      rating
    }]);

  if (dbError) {
    console.error("Database insert error:", dbError);
    throw new Error("Failed to insert game into database");
  }

  // Revalidate the games page to show new data
  revalidatePath("/games");
  revalidatePath("/sys-override/games");
}

export async function updateGameStatus(id: string, status: GameStatus) {
  await ensureAdmin();

  const { error } = await supabaseAdmin
    .from("games")
    .update({ status })
    .eq("id", id);

  if (error) {
    throw new Error("Failed to update status");
  }

  revalidatePath("/games");
  revalidatePath("/sys-override/games");
}

export async function deleteGame(id: string, coverImageUrl: string) {
  await ensureAdmin();

  // 1. Delete from DB
  const { error: dbError } = await supabaseAdmin
    .from("games")
    .delete()
    .eq("id", id);

  if (dbError) {
    console.error("Delete error:", dbError);
    throw new Error("Failed to delete game from database");
  }

  // 2. Try to extract filename and delete from storage
  try {
    const urlParts = coverImageUrl.split('/');
    const fileName = urlParts[urlParts.length - 1];
    
    if (fileName && !fileName.includes('overlays/')) {
      await supabaseAdmin.storage.from("game-covers").remove([fileName]);
    }
  } catch (err) {
    console.warn("Could not delete image from storage:", err);
    // Non-fatal, proceed anyway
  }

  revalidatePath("/games");
  revalidatePath("/sys-override/games");
}

export async function updateGame(formData: FormData) {
  await ensureAdmin();

  const id = formData.get("id") as string;
  const name = formData.get("name") as string;
  const genre = formData.get("genre") as string;
  const status = formData.get("status") as GameStatus;
  const oldImageUrl = formData.get("oldImageUrl") as string;
  const coverImage = formData.get("coverImage") as File | null;
  const notes = formData.get("notes") as string | null;
  const ratingRaw = formData.get("rating") as string | null;
  const rating = ratingRaw ? parseFloat(ratingRaw) : null;

  if (!id || !name || !genre || !status) {
    throw new Error("Missing required fields");
  }

  let newImageUrl = oldImageUrl;

  if (coverImage && coverImage.size > 0) {
    const fileExt = coverImage.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabaseAdmin
      .storage
      .from("game-covers")
      .upload(fileName, coverImage, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw new Error("Failed to upload new image");
    }

    const { data: publicUrlData } = supabaseAdmin.storage.from("game-covers").getPublicUrl(fileName);
    newImageUrl = publicUrlData.publicUrl;

    try {
      const urlParts = oldImageUrl.split('/');
      const oldName = urlParts[urlParts.length - 1];
      if (oldName && oldName !== fileName && !oldName.includes('overlays/')) {
        await supabaseAdmin.storage.from("game-covers").remove([oldName]);
      }
    } catch {}
  }

  const { error: updateError } = await supabaseAdmin
    .from("games")
    .update({ 
      name, 
      genre, 
      status, 
      cover_image_url: newImageUrl,
      notes,
      rating
    })
    .eq("id", id);

  if (updateError) {
    throw new Error("Failed to update game");
  }

  revalidatePath("/games");
  revalidatePath("/sys-override/games");
}

export async function uploadOverlay(statusId: string, file: File) {
  await ensureAdmin();

  if (!file || file.size === 0) throw new Error("No file provided");

  const fileName = `overlays/${statusId}.png`;

  const { error } = await supabaseAdmin
    .storage
    .from("game-covers")
    .upload(fileName, file, {
      cacheControl: "0",
      upsert: true,
    });

  if (error) {
    console.error("Overlay upload error:", error);
    throw new Error("Failed to upload overlay");
  }

  revalidatePath("/games");
  revalidatePath("/sys-override/games");
}

export async function getOverlayUrls() {
  // Returns deterministic URLs with a cache-busting timestamp based on last updated time
  const { data, error } = await supabaseAdmin.storage.from("game-covers").list("overlays");
  
  const baseUrl = supabaseAdmin.storage.from("game-covers").getPublicUrl("overlays").data.publicUrl;
  const urls: Record<string, string> = {};

  if (!error && data) {
    data.forEach((file) => {
      const statusId = file.name.replace(".png", "");
      // Append updated_at as timestamp to bust CDN/Next.js cache when replaced
      const timestamp = file.updated_at ? new Date(file.updated_at).getTime() : Date.now();
      urls[statusId] = `${baseUrl}/${file.name}?t=${timestamp}`;
    });
  }
  
  return urls;
}
