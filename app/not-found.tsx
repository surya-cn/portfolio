import type { Metadata } from "next";
import localFont from "next/font/local";
import Ps5NotFound from "@/components/Ps5NotFound";

const figtree = localFont({
  src: "../node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2",
  weight: "300 900",
  variable: "--font-ps5",
  display: "swap",
});

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className={figtree.variable}>
      <Ps5NotFound />
    </div>
  );
}
