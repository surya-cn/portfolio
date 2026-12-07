import { unstable_cache } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase";
import { PERSONAL_INFO } from "@/lib/content";

/**
 * The live resume link. It is stored as a tiny JSON file in a private Supabase Storage bucket
 * (no database table needed), changed from the admin page, and read by the /resume redirect.
 * Server-only: uses the service-role client.
 */
const BUCKET = "site-settings";
const FILE = "resume.json";
export const RESUME_TAG = "resume-link";

async function readStored(): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(FILE);
    if (error || !data) return null;
    const parsed = JSON.parse(await data.text()) as { url?: unknown };
    return typeof parsed.url === "string" && isValidResumeUrl(parsed.url) ? parsed.url : null;
  } catch {
    return null;
  }
}

/** Current resume link: the stored one, else the default in lib/content. Cached until changed. */
export const getResumeUrl = unstable_cache(
  async (): Promise<string> => (await readStored()) ?? PERSONAL_INFO.resumeUrl ?? "",
  ["resume-url"],
  { tags: [RESUME_TAG], revalidate: 3600 }
);

export async function saveResumeUrl(url: string): Promise<void> {
  // first save creates the private bucket; later saves just overwrite the file
  const { error: bucketError } = await supabaseAdmin.storage.createBucket(BUCKET, { public: false });
  if (bucketError && !/exist/i.test(bucketError.message)) throw new Error(bucketError.message);
  const body = new Blob([JSON.stringify({ url, updatedAt: new Date().toISOString() })], { type: "application/json" });
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(FILE, body, { upsert: true, cacheControl: "0", contentType: "application/json" });
  if (error) throw new Error(error.message);
}

export function isValidResumeUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && url.length <= 500;
  } catch {
    return false;
  }
}

/** Google Drive share links become direct-download links; any other URL is used as is. */
export function toDownloadUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname === "drive.google.com") {
      const id = u.pathname.match(/\/file\/d\/([^/]+)/)?.[1] ?? u.searchParams.get("id");
      if (id) return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
    }
  } catch {
    // fall through
  }
  return url;
}
