import HeroSection from "@/components/home/HeroSection";
import AboutSection from "@/components/home/AboutSection";
import SkillsSection from "@/components/home/SkillsSection";
import MarioGame from "@/components/home/MarioGame";

export default function Home() {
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
