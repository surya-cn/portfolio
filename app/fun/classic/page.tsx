import HeroSection from "@/components/home/HeroSection";
import AboutSection from "@/components/home/AboutSection";
import SkillsSection from "@/components/home/SkillsSection";
import MarioGame from "@/components/home/MarioGame";
import { Metadata } from "next";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Surya CN | The Lazy Genius XD — Classic Portfolio",
  description: "Surya CN's classic portfolio. Senior QA Engineer & Anti-Cheat Validation Tester at Electronic Arts.",
  alternates: {
    canonical: ROUTES.classic,
  },
};

export default function ClassicHome() {
  return (
    <main className="relative min-h-screen flex flex-col w-full">
      <HeroSection />
      <AboutSection />
      <SkillsSection />
      <div id="game">
        <MarioGame />
      </div>
    </main>
  );
}
