import AboutHero from "@/components/about/AboutHero";
import Timeline from "@/components/about/Timeline";
import InterestsGrid from "@/components/about/InterestsGrid";

export const metadata = {
  title: "About | Surya CN",
  description: "Senior QA Engineer & Vibe Coder",
};

export default function AboutPage() {
  return (
    <main className="min-h-screen relative flex flex-col items-center bg-[var(--bg-primary)] overflow-hidden font-sans pt-12 pb-24">
      {/* Background gradients inherited from globals or add specific ones if needed */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-[50vw] h-[50vw] bg-[var(--accent-cyan)] rounded-full mix-blend-screen filter blur-[100px] opacity-[0.03]" />
        <div className="absolute bottom-0 right-1/4 w-[50vw] h-[50vw] bg-purple-500 rounded-full mix-blend-screen filter blur-[100px] opacity-[0.03]" />
      </div>

      <AboutHero />
      <Timeline />
      <InterestsGrid />
    </main>
  );
}
