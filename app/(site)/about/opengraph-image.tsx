import { PERSONAL_INFO } from "@/lib/content/personal";
import { ABOUT_COPY } from "@/lib/content/portfolio";
import { OG_SIZE, renderPortfolioOgImage } from "@/lib/ogCard";

export const runtime = "edge";
export const alt = `${ABOUT_COPY.title} | ${PERSONAL_INFO.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderPortfolioOgImage({
    badge: ABOUT_COPY.title,
    title: `${PERSONAL_INFO.name} — Background & Record`,
    subtitle: ABOUT_COPY.lead,
    pathLabel: "thelazygeniusxd.com/about",
  });
}
