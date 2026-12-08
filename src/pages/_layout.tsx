import { LiveDataProvider } from "@/contexts/LiveDataContext";
import { InstanceTabProvider } from "@/contexts/InstanceTabContext";
import Footer from "../components/Footer";
import NavBar from "../components/NavBar";
import { AuroraBackdrop } from "@/components/koumei/AuroraBackdrop";
import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useViewTransitionActive } from "@/lib/viewTransitionState";
import { RevealBoundary } from "@/components/motion/reveal";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import {
  DEFAULT_BODY_FONT,
  DEFAULT_DISPLAY_FONT,
  applyThemeFonts,
  resolveFontFamilyKey,
} from "@/lib/font-store";
import {
  DEFAULT_ACCENT_COLOR,
  applyThemeAccent,
  resolveAccentColorKey,
} from "@/lib/accent-store";

const IndexLayout = () => {
  const InnerLayout = () => {
    const { themeSettings } = usePublicInfo();
    const location = useLocation();
    const viewTransitionActive = useViewTransitionActive();
    const reducedMotion = useReducedMotion();
    const routeSection = location.pathname.split("/").filter(Boolean)[0] ?? "home";
    const configuredDisplayFont =
      themeSettings.displayFont ?? themeSettings.fontFamily;
    const configuredBodyFont = themeSettings.bodyFont;
    const configuredAccent = themeSettings.accentColor;

    useEffect(() => {
      applyThemeFonts(
        resolveFontFamilyKey(configuredDisplayFont, DEFAULT_DISPLAY_FONT),
        resolveFontFamilyKey(configuredBodyFont, DEFAULT_BODY_FONT),
      );
    }, [configuredDisplayFont, configuredBodyFont]);

    useEffect(() => {
      applyThemeAccent(
        resolveAccentColorKey(configuredAccent, DEFAULT_ACCENT_COLOR),
      );
    }, [configuredAccent]);

    const transition = reducedMotion
      ? { duration: 0 }
      : { duration: 0.14, ease: "easeOut" as const };

    return (
      <InstanceTabProvider>
        <div className="relative min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] font-sans overflow-x-clip">
          <AuroraBackdrop />
          <NavBar />
          <main className="relative z-10 flex-1 w-full max-w-[1560px] mx-auto px-4 sm:px-8 pt-5 pb-9">
            <motion.div
              key={routeSection}
              initial={viewTransitionActive ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={transition}
            >
              <RevealBoundary>
                <Outlet />
              </RevealBoundary>
            </motion.div>
          </main>
          <Footer />
        </div>
      </InstanceTabProvider>
    );
  };

  return (
    <LiveDataProvider>
      <InnerLayout />
    </LiveDataProvider>
  );
};

export default IndexLayout;
