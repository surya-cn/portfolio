import LenisProvider from "@/components/layout/LenisProvider";
import CustomCursor from "@/components/cursor/CustomCursor";
import CommandPalette from "@/components/ui/CommandPalette";
import NoiseTexture from "@/components/effects/NoiseTexture";
import Navbar from "@/components/layout/Navbar";
import FloatingBadge from "@/components/ui/FloatingBadge";
import GlobalBackground from "@/components/layout/GlobalBackground";
import AquariumOverlay from "@/components/ui/AquariumOverlay";
import MemeStamps from "@/components/ui/MemeStamps";
import ModeSwitcher from "@/components/ui/ModeSwitcher";
import DebugUiReport from "@/components/world/DebugUiReport";
import MainPortfolioButton from "@/components/ui/MainPortfolioButton";

/**
 * The "fun" site (/fun): 3D world + classic ReflexOS portfolio.
 * All ReflexOS chrome is scoped here so the production portfolio at / and the
 * admin / privacy pages never inherit it.
 */
export default function FunLayout({ children }: { children: React.ReactNode }) {
  return (
    <LenisProvider>
      <GlobalBackground />
      <NoiseTexture />
      <CustomCursor />
      <CommandPalette />

      <ModeSwitcher />
      <MainPortfolioButton />
      <Navbar />
      <FloatingBadge />
      <AquariumOverlay />
      <MemeStamps />
      {process.env.NEXT_PUBLIC_E2E && <DebugUiReport />}

      {children}
    </LenisProvider>
  );
}
