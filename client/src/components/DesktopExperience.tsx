import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { ScrollControls, Scroll, useScroll as useDreiScroll } from "@react-three/drei";
import { usePortfolio } from "../lib/stores/usePortfolio";
import LandingPage from "./LandingPage";
import LoadingScreen from "./LoadingScreen";
import ProjectShowcase from "./ProjectShowcase";
import LandingHero from "./LandingHero";
import CustomCursor from "./CustomCursor";

function DesktopProjectShowcase() {
  const scroll = useDreiScroll();
  const getScrollEl = useCallback(() => scroll?.el ?? null, [scroll]);
  return <ProjectShowcase getScrollEl={getScrollEl} />;
}

export default function DesktopExperience() {
  const { theme } = usePortfolio();
  const [loadingDone, setLoadingDone] = useState(false);
  const [pagesCount, setPagesCount] = useState(5.0);
  const htmlContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!htmlContainerRef.current) return;

    const updatePages = () => {
      if (!htmlContainerRef.current) return;
      const height = htmlContainerRef.current.getBoundingClientRect().height;
      const viewportHeight = window.innerHeight;
      if (viewportHeight > 0) setPagesCount(height / viewportHeight);
    };

    const observer = new ResizeObserver(updatePages);
    observer.observe(htmlContainerRef.current);
    window.addEventListener("resize", updatePages, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updatePages);
    };
  }, [loadingDone]);

  return (
    <>
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: [0, 0, 5],
          fov: 50,
          near: 0.1,
          far: 1000,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
        }}
        className="absolute inset-0 z-10"
      >
        <Suspense fallback={null}>
          <ScrollControls pages={pagesCount} damping={0.12}>
            <LandingPage scrollProgress={0} />

            <Scroll html style={{ width: "100%", left: 0, right: 0 }}>
              <div ref={htmlContainerRef} className="w-full">
                <LandingHero loadingDone={loadingDone} />
                <DesktopProjectShowcase />
                <div className={`w-full h-[100vh] flex items-center justify-center ${theme === "light" ? "bg-zinc-900" : "bg-[#121214] border-t border-zinc-900"}`}>
                  <h2 className={`font-serif italic text-4xl ${theme === "light" ? "text-white" : "text-stone-300"}`}>More to come...</h2>
                </div>
              </div>
            </Scroll>
          </ScrollControls>
        </Suspense>
      </Canvas>

      {!loadingDone && (
        <LoadingScreen onFinished={() => setLoadingDone(true)} />
      )}

      <CustomCursor />
    </>
  );
}
