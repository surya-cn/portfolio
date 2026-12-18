import { PERSONAL_INFO } from "@/lib/content/personal";
import { CONTACT_COPY } from "@/lib/content/portfolio";
import { OG_SIZE, renderPortfolioOgImage } from "@/lib/ogCard";

export const runtime = "edge";
export const alt = `${CONTACT_COPY.title} | ${PERSONAL_INFO.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderPortfolioOgImage({
    badge: CONTACT_COPY.title,
    title: "Get in touch with Surya CN",
    subtitle: CONTACT_COPY.lead,
    pathLabel: "thelazygeniusxd.com/contact",
  });
}
