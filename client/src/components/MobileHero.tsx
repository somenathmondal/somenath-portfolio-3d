import { useEffect, useRef, useState, useCallback, RefObject } from "react";
import { motion } from "framer-motion";
import { Sun, Moon, ChevronDown } from "lucide-react";
import { usePortfolio } from "../lib/stores/usePortfolio";
import posthog from "posthog-js";

const AUTO_SCROLL_DELAY_MS = 5000;

interface MobileHeroProps {
  scrollContainerRef: RefObject<HTMLDivElement>;
}

const SOCIAL_LINKS = [
  { label: "Email", href: "mailto:somenathdolman@gmail.com", platform: "email", external: false },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/somenath-mondal-xr-tech/", platform: "linkedin", external: true },
  { label: "GitHub", href: "https://github.com/somenathmondal", platform: "github", external: true },
  { label: "YouTube", href: "https://www.youtube.com/@IITPodcastwithSomenath", platform: "youtube", external: true },
  { label: "Spotify", href: "https://open.spotify.com/show/2OkRCNNTbwaAB2CElTDdYH?si=9_ikF-n-RBexQXMuwvxr9g", platform: "spotify", external: true },
];

export default function MobileHero({ scrollContainerRef }: MobileHeroProps) {
  const { theme, toggleTheme } = usePortfolio();
  const isLight = theme === "light";

  const [autoActive, setAutoActive] = useState(true);
  const canceledRef = useRef(false);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const scrollToProjects = useCallback(() => {
    const scroller = scrollContainerRef.current;
    const targetEl = document.getElementById("projects-showcase");
    if (!scroller || !targetEl) return;

    const startTop = scroller.scrollTop;
    const targetTop = targetEl.offsetTop;
    const delta = targetTop - startTop;
    if (Math.abs(delta) < 10) return;

    const duration = 780;
    const t0 = performance.now();
    const easeInOutCubic = (x: number) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / duration);
      scroller.scrollTop = startTop + delta * easeInOutCubic(u);
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [scrollContainerRef]);

  // Smooth 5-second auto-scroll into Projects (cancels immediately on manual touch or scroll)
  useEffect(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller || canceledRef.current) return;
    if (scroller.scrollTop > 20) {
      canceledRef.current = true;
      setAutoActive(false);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();

    const cancel = () => {
      if (canceledRef.current) return;
      canceledRef.current = true;
      setAutoActive(false);
      if (rafId) cancelAnimationFrame(rafId);
    };

    const onScroll = () => {
      if (scroller.scrollTop > 16) cancel();
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("touchstart", cancel, { passive: true });
    scroller.addEventListener("wheel", cancel, { passive: true });

    const tick = (now: number) => {
      if (canceledRef.current) return;
      const frac = Math.min(1, (now - startTs) / AUTO_SCROLL_DELAY_MS);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${frac.toFixed(4)})`;
      }
      if (frac >= 1) {
        canceledRef.current = true;
        setAutoActive(false);
        scrollToProjects();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("touchstart", cancel);
      scroller.removeEventListener("wheel", cancel);
    };
  }, [scrollContainerRef, scrollToProjects]);

  return (
    <section
      className={`relative w-full min-h-[100dvh] flex flex-col justify-between px-6 pb-8 overflow-hidden select-none ${
        isLight ? "bg-[#FAF6F0] text-zinc-950" : "bg-[#09090b] text-white"
      }`}
      style={{
        paddingTop: "calc(18px + env(safe-area-inset-top))",
        paddingBottom: "calc(24px + env(safe-area-inset-bottom))",
      }}
    >
      {/* Lightweight static radial glow echoing the portrait's teal & warm gold palette (0 animation cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? "radial-gradient(75% 45% at 50% 28%, rgba(2, 116, 142, 0.12) 0%, rgba(212, 160, 55, 0.08) 45%, transparent 78%)"
            : "radial-gradient(75% 45% at 50% 28%, rgba(2, 116, 142, 0.24) 0%, rgba(212, 160, 55, 0.08) 46%, transparent 78%)",
        }}
      />

      {/* Top Row: Live Status + Theme Toggle */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex items-center justify-between"
      >
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-500 font-bold text-[9px] tracking-[0.18em] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Available</span>
        </div>

        <button
          type="button"
          onClick={() => {
            toggleTheme();
            const nextTheme = theme === "light" ? "dark" : "light";
            posthog.capture("theme_toggled", { new_theme: nextTheme });
          }}
          aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          className={`w-10 h-10 rounded-full border flex items-center justify-center transition-transform duration-150 active:scale-90 ${
            isLight
              ? "border-zinc-300 bg-white text-zinc-800 shadow-sm"
              : "border-white/15 bg-white/5 text-white"
          }`}
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </motion.header>

      {/* Center: Animated Portrait Medallion + Purposeful Choreographed Typography */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto py-6">
        {/* Animated Portrait with Orbiting Spatial Ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 210, damping: 20, delay: 0.08 }}
          whileTap={{ scale: 0.94 }}
          className="relative mb-7 flex items-center justify-center"
        >
          {/* Fine architectural orbital ring rotating gently around portrait (GPU transform only) */}
          <svg
            viewBox="0 0 200 200"
            aria-hidden="true"
            className="animate-spin-very-slow absolute w-[184px] h-[184px] pointer-events-none"
            fill="none"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              stroke={isLight ? "rgba(2, 116, 142, 0.28)" : "rgba(20, 184, 166, 0.34)"}
              strokeWidth="1"
              strokeDasharray="4 7"
            />
            <circle cx="190" cy="100" r="3.5" fill="#02748e" />
            <circle cx="22" cy="55" r="2.5" fill="#eab308" opacity="0.85" />
          </svg>

          {/* Subtle warm-gold inner rim + floating portrait */}
          <div
            className="animate-avatar-float relative w-[144px] h-[144px] rounded-full p-[3px] shadow-xl"
            style={{
              background: "linear-gradient(135deg, #02748e 0%, #eab308 100%)",
            }}
          >
            <div className={`w-full h-full rounded-full overflow-hidden p-[2px] ${isLight ? "bg-[#FAF6F0]" : "bg-[#09090b]"}`}>
              <img
                src="/somenath-avatar.webp"
                alt="Somenath Mondal"
                width={144}
                height={144}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
        </motion.div>

        {/* Tracked Eyebrow */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`text-[10px] font-mono tracking-[0.26em] uppercase mb-3 ${
            isLight ? "text-[#02748e]" : "text-teal-400"
          }`}
        >
          Creative Technologist · Bangalore
        </motion.p>

        {/* Masked Editorial Name Reveal */}
        <h1 className="font-serif text-[46px] leading-[0.98] tracking-tight mb-4">
          <span className="block overflow-hidden">
            <motion.span
              initial={{ y: "105%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.58, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              Somenath
            </motion.span>
          </span>
          <span className="block overflow-hidden">
            <motion.span
              initial={{ y: "105%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.58, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className={`block italic ${isLight ? "text-zinc-600" : "text-stone-300"}`}
            >
              Mondal
            </motion.span>
          </span>
        </h1>

        {/* Signature Tagline Pill */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className={`px-4 py-2 rounded-full border mb-4 ${
            isLight
              ? "bg-white border-zinc-200 text-zinc-900 shadow-sm"
              : "bg-white/5 border-white/10 text-zinc-100"
          }`}
        >
          <span className="text-xs font-medium tracking-wide" style={{ fontFamily: "'Ubuntu', sans-serif" }}>
            Putting the <strong className="font-bold">JOY</strong> in 3D <span className="animate-heartbeat ml-0.5">❤️</span>
          </span>
        </motion.div>

        {/* Purposeful Value Prop */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.62, ease: [0.22, 1, 0.36, 1] }}
          className={`max-w-[300px] text-[13px] leading-relaxed mb-6 ${
            isLight ? "text-zinc-600" : "text-stone-400"
          }`}
        >
          Building real-time <strong className={isLight ? "text-zinc-900 font-medium" : "text-white font-medium"}>WebGL, XR &amp; interactive 3D</strong> worlds that run straight in your browser.
        </motion.p>

        {/* Direct Links */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
        >
          {SOCIAL_LINKS.map((item) => (
            <a
              key={item.platform}
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              onClick={() => posthog.capture("social_link_clicked", { platform: item.platform })}
              className={`text-[10px] font-mono uppercase tracking-[0.16em] pb-0.5 border-b transition-opacity active:opacity-60 ${
                isLight
                  ? "text-zinc-800 border-zinc-300"
                  : "text-stone-300 border-white/20"
              }`}
            >
              {item.label}
            </a>
          ))}
        </motion.div>
      </div>

      {/* Bottom Invitation: Scroll Below for Projects + 5s Auto-Scroll Progress */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        <button
          type="button"
          onClick={() => {
            canceledRef.current = true;
            setAutoActive(false);
            scrollToProjects();
          }}
          className={`group flex flex-col items-center gap-2 px-5 py-2.5 rounded-2xl border transition-transform duration-150 active:scale-95 ${
            isLight
              ? "bg-white border-zinc-200/90 text-zinc-900 shadow-sm"
              : "bg-white/[0.04] border-white/12 text-white"
          }`}
        >
          <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em]">
            <span>{autoActive ? "Scroll below for projects" : "Explore Projects"}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </span>
          {autoActive && (
            <span className={`block w-36 h-[2px] rounded-full overflow-hidden ${
              isLight ? "bg-zinc-200" : "bg-white/15"
            }`}>
              <span
                ref={progressBarRef}
                className="block w-full h-full origin-left bg-[#02748e]"
                style={{ transform: "scaleX(0)", willChange: "transform" }}
              />
            </span>
          )}
        </button>
      </motion.div>
    </section>
  );
}
