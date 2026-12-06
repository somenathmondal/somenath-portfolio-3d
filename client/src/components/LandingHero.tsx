import { useEffect, useRef, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useScroll as useDreiScroll } from "@react-three/drei";
import { Sun, Moon, ChevronDown } from "lucide-react";
import { usePortfolio } from "../lib/stores/usePortfolio";
import posthog from "posthog-js";

const AUTO_SCROLL_DELAY_MS = 5000;

interface LandingHeroProps {
  loadingDone?: boolean;
}

export default function LandingHero({ loadingDone = true }: LandingHeroProps) {
  const { theme, toggleTheme } = usePortfolio();
  const scroll = useDreiScroll();
  const [autoActive, setAutoActive] = useState(false);
  const canceledRef = useRef(false);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const smoothScrollToProjects = useCallback(() => {
    const scrollEl = scroll?.el;
    if (!scrollEl) return;
    const targetEl = document.getElementById("projects-showcase");
    const targetTop = targetEl ? targetEl.offsetTop : window.innerHeight;
    const startTop = scrollEl.scrollTop;
    const delta = targetTop - startTop;
    if (Math.abs(delta) < 10) return;

    const duration = 850;
    const t0 = performance.now();
    const easeInOutCubic = (x: number) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / duration);
      scrollEl.scrollTop = startTop + delta * easeInOutCubic(u);
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [scroll]);

  // Auto-scroll smoothly into Projects 5 seconds after load (cancels immediately on manual scroll)
  useEffect(() => {
    if (!loadingDone || canceledRef.current) return;
    const scrollEl = scroll?.el;
    if (!scrollEl || scrollEl.scrollTop > 20) return;

    setAutoActive(true);
    let rafId = 0;
    const startTs = performance.now();

    const cancel = () => {
      if (canceledRef.current) return;
      canceledRef.current = true;
      setAutoActive(false);
      if (rafId) cancelAnimationFrame(rafId);
    };

    const onScroll = () => {
      if (scrollEl.scrollTop > 18) cancel();
    };
    const onTouch = () => cancel();

    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    scrollEl.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("wheel", onTouch, { passive: true });

    const tick = (now: number) => {
      if (canceledRef.current) return;
      const frac = Math.min(1, (now - startTs) / AUTO_SCROLL_DELAY_MS);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${frac.toFixed(4)})`;
      }
      if (frac >= 1) {
        canceledRef.current = true;
        setAutoActive(false);
        smoothScrollToProjects();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      scrollEl.removeEventListener("scroll", onScroll);
      scrollEl.removeEventListener("touchstart", onTouch);
      window.removeEventListener("wheel", onTouch);
    };
  }, [loadingDone, scroll, smoothScrollToProjects]);

  return (
    <div className="w-full h-screen relative overflow-hidden select-none flex flex-col justify-between">
      {/* Top Header Section */}
      <header className="w-full p-8 md:p-12 flex justify-between items-start z-30 pointer-events-none">
        {/* Profile Info */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 1, delay: 0.2 }} 
          className="flex flex-col pointer-events-auto"
        >
          <h1 className={`text-3xl md:text-5xl font-serif italic leading-tight ${theme === 'light' ? 'text-black' : 'text-white'}`}>
            Somenath Mondal
          </h1>
          <span className={`text-[8px] md:text-[9px] tracking-[0.3em] uppercase font-mono mt-1 text-left ${theme === 'light' ? 'text-zinc-400' : 'text-orange-200/60'}`}>
            CREATIVE TECHNOLOGIST & SPATIAL DEV
          </span>
        </motion.div>

        {/* Status Pill & Theme Toggle */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 1, delay: 0.4 }} 
          className="flex items-center gap-4 pointer-events-auto"
        >
          {/* Status Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-500 font-bold text-[8px] tracking-widest uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>AVAILABLE</span>
          </div>

          {/* Theme Toggle Button */}
          <button 
            onClick={() => {
              toggleTheme();
              const nextTheme = theme === 'light' ? 'dark' : 'light';
              posthog.capture("theme_toggled", { new_theme: nextTheme });
              if (typeof window !== "undefined" && (window as any).gtag) {
                (window as any).gtag("event", "theme_toggled", {
                  new_theme: nextTheme
                });
              }
            }}
            className={`flex items-center justify-center p-2 rounded-full border ${
              theme === 'light' 
                ? 'border-zinc-300 hover:border-black text-zinc-600 hover:text-black bg-white/50' 
                : 'border-stone-800 hover:border-white text-stone-300 hover:text-white bg-white/5'
            } transition-all duration-300`}
            title={theme === 'light' ? "Switch to Dark Mode" : "Switch to Light Mode"}
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </motion.div>
      </header>

      {/* Main Content Area: Centered Tagline Framing the 3D Initials */}
      <main className="w-full flex-grow relative h-full flex items-center justify-center pointer-events-none">
        <div className="absolute top-[90%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-fit px-6 py-3 rounded-full border border-zinc-300/40 dark:border-white/10 bg-white/80 dark:bg-zinc-900/80 md:bg-zinc-100/30 md:dark:bg-black/15 md:backdrop-blur-[12px] shadow-sm transition-transform duration-300 ease-out hover:scale-105 pointer-events-auto">
          <motion.div 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 1.2, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full flex items-center justify-center"
          >
            <h2 
              className={`text-sm md:text-lg lg:text-xl font-medium tracking-wide leading-none whitespace-nowrap ${
                theme === 'light' ? 'text-zinc-800' : 'text-zinc-200'
              }`}
              style={{ fontFamily: "'Ubuntu', sans-serif" }}
            >
              Putting the <span className="font-bold text-black dark:text-white">JOY</span> in 3D <span className="animate-heartbeat ml-1">❤️</span>
            </h2>
          </motion.div>
        </div>
      </main>

      {/* Bottom Footer Section */}
      <footer className="w-full p-8 md:p-12 flex flex-col md:flex-row justify-between items-center md:items-end z-30 pointer-events-none gap-6 md:gap-0">
        {/* Metadata */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 1, delay: 1 }} 
          className="flex gap-8 md:gap-12 pointer-events-auto"
        >
          <div className="flex flex-col text-left">
            <span className={`text-[8px] md:text-[9px] tracking-widest uppercase mb-1 ${theme === 'light' ? 'text-zinc-500' : 'text-orange-200/50'}`}>
              Location
            </span>
            <span className={`text-[10px] md:text-xs font-medium ${theme === 'light' ? 'text-black' : 'text-white'}`}>
              Bangalore, India
            </span>
          </div>
          <div className="flex flex-col text-left">
            <span className={`text-[8px] md:text-[9px] tracking-widest uppercase mb-1 ${theme === 'light' ? 'text-zinc-500' : 'text-orange-200/50'}`}>
              Expertise
            </span>
            <span className={`text-[10px] md:text-xs font-medium ${theme === 'light' ? 'text-black' : 'text-white'}`}>
              WebGL / XR / Computer Vision
            </span>
          </div>
        </motion.div>

        {/* Direct Links */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 1, delay: 1.4 }} 
          className="flex flex-col items-center md:items-end gap-3 md:gap-4 pointer-events-auto"
        >
          <div className="flex gap-4 md:gap-8 flex-wrap justify-center md:justify-end">
            <a
              href="mailto:somenathdolman@gmail.com"
              onClick={() => {
                posthog.capture("social_link_clicked", { platform: "email" });
                if (typeof window !== "undefined" && (window as any).gtag) {
                  (window as any).gtag("event", "social_link_clicked", { platform: "email" });
                }
              }}
              className={`text-[8px] md:text-[10px] tracking-widest uppercase font-bold border-b transition-colors ${
                theme === 'light'
                  ? 'text-black border-black hover:text-zinc-500 hover:border-zinc-500'
                  : 'text-white border-white hover:text-orange-200 hover:border-orange-200'
              }`}
            >
              Email
            </a>
            <a
              href="https://www.linkedin.com/in/somenath-mondal-xr-tech/"
              target="_blank" 
              rel="noopener noreferrer" 
              onClick={() => {
                posthog.capture("social_link_clicked", { platform: "linkedin" });
                if (typeof window !== "undefined" && (window as any).gtag) {
                  (window as any).gtag("event", "social_link_clicked", { platform: "linkedin" });
                }
              }}
              className={`text-[8px] md:text-[10px] tracking-widest uppercase font-bold border-b transition-colors ${
                theme === 'light' 
                  ? 'text-black border-black hover:text-zinc-500 hover:border-zinc-500' 
                  : 'text-white border-white hover:text-orange-200 hover:border-orange-200'
              }`}
            >
              LinkedIn
            </a>
            <a 
              href="https://github.com/somenathmondal" 
              target="_blank" 
              rel="noopener noreferrer" 
              onClick={() => {
                posthog.capture("social_link_clicked", { platform: "github" });
                if (typeof window !== "undefined" && (window as any).gtag) {
                  (window as any).gtag("event", "social_link_clicked", { platform: "github" });
                }
              }}
              className={`text-[8px] md:text-[10px] tracking-widest uppercase font-bold border-b transition-colors ${
                theme === 'light' 
                  ? 'text-black border-black hover:text-zinc-500 hover:border-zinc-500' 
                  : 'text-white border-white hover:text-orange-200 hover:border-orange-200'
              }`}
            >
              GitHub
            </a>
            <a 
              href="https://www.youtube.com/@IITPodcastwithSomenath" 
              target="_blank" 
              rel="noopener noreferrer" 
              onClick={() => {
                posthog.capture("social_link_clicked", { platform: "youtube" });
                if (typeof window !== "undefined" && (window as any).gtag) {
                  (window as any).gtag("event", "social_link_clicked", { platform: "youtube" });
                }
              }}
              className={`text-[8px] md:text-[10px] tracking-widest uppercase font-bold border-b transition-colors ${
                theme === 'light' 
                  ? 'text-black border-black hover:text-zinc-500 hover:border-zinc-500' 
                  : 'text-white border-white hover:text-orange-200 hover:border-orange-200'
              }`}
            >
              YouTube
            </a>
            <a 
              href="https://open.spotify.com/show/2OkRCNNTbwaAB2CElTDdYH?si=9_ikF-n-RBexQXMuwvxr9g" 
              target="_blank" 
              rel="noopener noreferrer" 
              onClick={() => {
                posthog.capture("social_link_clicked", { platform: "spotify" });
                if (typeof window !== "undefined" && (window as any).gtag) {
                  (window as any).gtag("event", "social_link_clicked", { platform: "spotify" });
                }
              }}
              className={`text-[8px] md:text-[10px] tracking-widest uppercase font-bold border-b transition-colors ${
                theme === 'light' 
                  ? 'text-black border-black hover:text-zinc-500 hover:border-zinc-500' 
                  : 'text-white border-white hover:text-orange-200 hover:border-orange-200'
              }`}
            >
              Spotify
            </a>
          </div>
          <span className={`text-[8px] md:text-[9px] tracking-[0.5em] uppercase ${theme === 'light' ? 'text-zinc-400' : 'text-stone-500'}`}>
            © 2026 Edition
          </span>
        </motion.div>
      </footer>

      {/* Scroll Down / 5s Auto-Scroll Into Projects Indicator */}
      <button
        type="button"
        onClick={() => {
          canceledRef.current = true;
          setAutoActive(false);
          smoothScrollToProjects();
        }}
        className="absolute bottom-5 md:bottom-8 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 px-4 py-1.5 rounded-full pointer-events-auto cursor-pointer focus:outline-none"
      >
        <span className={`text-[8px] tracking-[0.28em] font-mono uppercase ${
          theme === 'light' ? 'text-zinc-500' : 'text-orange-200/60'
        }`}>
          {autoActive ? "Entering Projects" : "Explore Projects"}
        </span>
        {autoActive ? (
          <span className={`block w-24 h-[2px] rounded-full overflow-hidden ${
            theme === 'light' ? 'bg-zinc-300/80' : 'bg-white/15'
          }`}>
            <span
              ref={progressBarRef}
              className={`block w-full h-full origin-left ${
                theme === 'light' ? 'bg-zinc-900' : 'bg-teal-400'
              }`}
              style={{ transform: "scaleX(0)", willChange: "transform" }}
            />
          </span>
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 ${
            theme === 'light' ? 'text-zinc-400' : 'text-orange-200/45'
          }`} />
        )}
      </button>
    </div>
  );
}
