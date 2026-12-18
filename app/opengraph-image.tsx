import { PERSONAL_INFO } from "@/lib/content/personal";
import { HOME_COPY } from "@/lib/content/portfolio";
import { OG_SIZE, renderPortfolioOgImage } from "@/lib/ogCard";

export const runtime = "edge";
export const alt = `${PERSONAL_INFO.name} | ${PERSONAL_INFO.title}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderPortfolioOgImage({
    badge: "Portfolio",
    title: HOME_COPY.heroLead,
    subtitle: PERSONAL_INFO.title,
    pathLabel: "thelazygeniusxd.com",
  });
}
