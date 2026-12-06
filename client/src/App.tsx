import { Suspense, useState, useEffect, useRef, lazy } from "react";
import { usePortfolio } from "./lib/stores/usePortfolio";
import MobileHero from "./components/MobileHero";
import { MobileProjectShowcase } from "./components/ProjectShowcase";
import { Analytics } from "@vercel/analytics/react";

// Desktop 3D WebGL experience (Three.js + R3F + Drei) is lazy-loaded ONLY on >= 768px
// so phones skip WebGL completely and get instant native 60-120fps scrolling!
const DesktopExperience = lazy(() => import("./components/DesktopExperience"));
const DebugPerfHUD = lazy(() => import("./components/DebugPerfHUD"));

function isDebugHash() {
  if (typeof window === "undefined") return false;
  return window.location.hash.toLowerCase().includes("debug");
}

function App() {
  const { theme } = usePortfolio();
  const [debugMode, setDebugMode] = useState(isDebugHash);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onHashChange = () => setDebugMode(isDebugHash());
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const bg = theme === "light" ? "#FAF6F0" : "#09090b";

  return (
    <div className="w-full h-full relative" style={{ background: bg }}>
      <Analytics />

      {isMobile ? (
        /* Pure Native-Scrolling Mobile Experience (Zero WebGL overhead, instant load!) */
        <div
          ref={mobileScrollRef}
          className="w-full h-full overflow-y-auto overflow-x-clip overscroll-y-contain no-scrollbar"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <MobileHero scrollContainerRef={mobileScrollRef} />
          <MobileProjectShowcase scrollContainerRef={mobileScrollRef} />
          <footer
            className={`w-full py-28 flex flex-col items-center justify-center gap-3 text-center px-6 ${
              theme === "light" ? "bg-zinc-900 text-white" : "bg-[#121214] text-stone-300 border-t border-zinc-900"
            }`}
          >
            <h2 className="font-serif italic text-3xl">More to come...</h2>
            <span className="text-[9px] font-mono uppercase tracking-[0.35em] opacity-45">
              © 2026 Somenath Mondal
            </span>
          </footer>
        </div>
      ) : (
        <Suspense fallback={<div className="w-full h-full" style={{ background: bg }} />}>
          <DesktopExperience />
        </Suspense>
      )}

      {debugMode && (
        <Suspense fallback={null}>
          <DebugPerfHUD
            onClose={() => {
              window.history.replaceState(null, "", window.location.pathname + window.location.search);
              setDebugMode(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
