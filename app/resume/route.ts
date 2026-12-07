import { NextResponse } from "next/server";
import { getResumeUrl, toDownloadUrl } from "@/lib/resume";
import { SITE_ROUTES } from "@/lib/routes";

export const dynamic = "force-dynamic";

/** /resume downloads the current resume; /resume?view opens it instead. */
export async function GET(req: Request) {
  const url = await getResumeUrl();
  if (!url) return NextResponse.redirect(new URL(SITE_ROUTES.contact, req.url), 307);
  const view = new URL(req.url).searchParams.has("view");
  const res = NextResponse.redirect(view ? url : toDownloadUrl(url), 307);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}
