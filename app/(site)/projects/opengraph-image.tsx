import { PERSONAL_INFO } from "@/lib/content/personal";
import { PROJECTS_COPY } from "@/lib/content/portfolio";
import { OG_SIZE, renderPortfolioOgImage } from "@/lib/ogCard";

export const runtime = "edge";
export const alt = `${PROJECTS_COPY.title} | ${PERSONAL_INFO.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderPortfolioOgImage({
    badge: PROJECTS_COPY.title,
    title: "Productions, Compliance & Tools",
    subtitle: PROJECTS_COPY.lead,
    pathLabel: "thelazygeniusxd.com/projects",
  });
}
