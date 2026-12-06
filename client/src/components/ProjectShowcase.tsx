import { useState, useRef, useCallback, useEffect, memo, lazy, Suspense, MouseEvent, RefObject } from "react";
import { projects, Project } from "../data/projects";
import { usePortfolio } from "../lib/stores/usePortfolio";
import ShowcaseMinimap from "./ShowcaseMinimap";
import posthog from "posthog-js";

const AllProjectsModal = lazy(() => import("./AllProjectsModal"));

const VIEWED_STORAGE_KEY = "somenath_viewed_projects_v1";

function readViewedIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(VIEWED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function getOffsetTopRelativeTo(el: HTMLElement, ancestor: HTMLElement | null): number {
  let top = 0;
  let curr: HTMLElement | null = el;
  while (curr && curr !== ancestor) {
    top += curr.offsetTop;
    curr = curr.offsetParent as HTMLElement | null;
  }
  return top;
}

interface StackCardProps {
  project: Project;
  index: number;
  total: number;
  isLight: boolean;
  isMobileViewport: boolean;
  isEmbedActive: boolean;
  isFocused: boolean;
  isViewed: boolean;
  registerSlotRef: (index: number, el: HTMLDivElement | null) => void;
  registerWrapRef: (index: number, el: HTMLDivElement | null) => void;
  onSetEmbedId: (id: string | null) => void;
  onCardClick: (project: Project) => void;
}

const StackCard = memo(function StackCard({
  project,
  index,
  total,
  isLight,
  isMobileViewport,
  isEmbedActive,
  isFocused,
  isViewed,
  registerSlotRef,
  registerWrapRef,
  onSetEmbedId,
  onCardClick,
}: StackCardProps) {
  const mediaCursorRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [localHovered, setLocalHovered] = useState(false);
  const [mediaHovered, setMediaHovered] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const isActive = localHovered || isFocused;
  const hasDesktopVideo = Boolean(project.video && !isMobileViewport && !isEmbedActive);

  // Drive persistent <video> play/pause strictly on desktop hover (zero cold decoder mount stall!)
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !hasDesktopVideo) return;
    if (localHovered) {
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } else {
      v.pause();
    }
  }, [localHovered, hasDesktopVideo]);

  const handleMouseLeave = () => {
    setLocalHovered(false);
    setMediaHovered(false);
  };

  const handleMediaMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (isMobileViewport || isEmbedActive) return;
    const pill = mediaCursorRef.current;
    if (!pill) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pill.style.transform = `translate3d(${(e.clientX - rect.left).toFixed(1)}px, ${(e.clientY - rect.top).toFixed(1)}px, 0) translate(-50%, -50%)`;
  };

  const cardNumber = String(index + 1).padStart(2, "0");

  // Crisp, GPU-friendly shadows (no 72px multi-layer blur overdraw)
  const cardShadow = isMobileViewport
    ? (isLight ? "0 8px 24px -8px rgba(15, 15, 20, 0.14)" : "0 10px 28px -8px rgba(0, 0, 0, 0.55)")
    : (isLight
        ? `0 2px 8px rgba(0, 0, 0, 0.05), 0 18px 36px -14px rgba(15, 15, 20, 0.14)`
        : `0 4px 12px rgba(0, 0, 0, 0.55), 0 20px 40px -14px rgba(0, 0, 0, 0.72)`);

  return (
    <div
      ref={(el) => registerSlotRef(index, el)}
      className="md:sticky md:top-28 w-full flex justify-center mb-6 md:mb-24 last:mb-0"
      style={{
        zIndex: index + 1,
        contentVisibility: isMobileViewport ? "auto" : undefined,
        containIntrinsicSize: isMobileViewport ? "auto 500px" : undefined,
      }}
    >
      <div
        ref={(el) => registerWrapRef(index, el)}
        className="relative w-full max-w-5xl"
      >
        {/* Editorial Index Watermark (desktop only) */}
        {!isMobileViewport && (
          <div
            aria-hidden="true"
            className={`hidden xl:block pointer-events-none select-none absolute -top-12 font-serif italic text-[110px] leading-none tracking-tighter transition-opacity duration-300 ${
              index % 2 === 0 ? "-left-24" : "-right-24"
            }`}
            style={{
              color: project.backgroundColor,
              opacity: isActive ? (isLight ? 0.22 : 0.28) : (isLight ? 0.08 : 0.1),
            }}
          >
            {cardNumber}
          </div>
        )}

        <div
          style={{
            contain: "layout style paint",
            borderColor: isActive ? `${project.backgroundColor}88` : undefined,
            boxShadow: cardShadow,
          }}
          onMouseEnter={() => { if (!isMobileViewport) setLocalHovered(true); }}
          onMouseLeave={handleMouseLeave}
          onClick={() => onCardClick(project)}
          className={`group relative w-full rounded-2xl md:rounded-3xl overflow-hidden cursor-pointer border transition-transform duration-200 ease-out md:hover:-translate-y-1.5 ${
            isLight
              ? "bg-white border-zinc-200/90"
              : "bg-zinc-900 border-zinc-800/80"
          }`}
        >
          {/* Crisp colored bottom accent rim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] z-30 transition-opacity duration-200"
            style={{
              opacity: isActive ? 1 : 0.3,
              background: `linear-gradient(90deg, transparent 5%, ${project.backgroundColor} 50%, transparent 95%)`,
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 lg:h-[460px]">
            {/* Visual Showcase */}
            <div
              onMouseEnter={() => { if (!isMobileViewport) setMediaHovered(true); }}
              onMouseLeave={() => setMediaHovered(false)}
              onMouseMove={handleMediaMouseMove}
              className="lg:col-span-7 relative overflow-hidden bg-zinc-950 border-b lg:border-b-0 lg:border-r border-inherit h-[215px] sm:h-[280px] lg:h-full"
            >
              {isEmbedActive ? (
                <div className="absolute inset-0 w-full h-full z-20 pointer-events-auto flex flex-col">
                  <div className={`w-full px-4 py-2 flex justify-between items-center z-30 ${
                    isLight ? "bg-zinc-100 text-black border-b border-zinc-200" : "bg-black text-white border-b border-stone-800"
                  }`}>
                    <span className="text-[9px] font-mono tracking-widest uppercase">PLAYING LIVE DEMO</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSetEmbedId(null);
                        posthog.capture("playable_demo_closed", { project_id: project.id });
                      }}
                      className={`text-[8px] font-mono tracking-widest uppercase border px-2 py-0.5 rounded ${
                        isLight
                          ? "border-zinc-300 text-zinc-700"
                          : "border-stone-700 text-stone-200 bg-white/5"
                      }`}
                    >
                      ✕ Close
                    </button>
                  </div>
                  <iframe
                    src={project.link}
                    title={project.title}
                    className="w-full flex-grow border-0 bg-black"
                    allow="autoplay; fullscreen; xr-spatial-tracking"
                  />
                </div>
              ) : (
                <>
                  {project.id === "feed-panda" && (
                    <span className={`absolute top-3.5 left-3.5 text-[9px] tracking-[0.2em] font-mono uppercase px-3 py-1 border rounded-full z-20 ${
                      isLight ? "border-zinc-300 text-zinc-700 bg-white/95" : "border-zinc-700 text-orange-200 bg-[#09090b]/95"
                    }`}>
                      Playable Demo
                    </span>
                  )}

                  {isViewed && (
                    <span className="absolute top-3.5 right-3.5 text-[9px] tracking-[0.16em] font-mono uppercase px-2.5 py-1 rounded-full z-20 bg-emerald-600 text-white">
                      ✓ Viewed
                    </span>
                  )}

                  {project.image && (
                    <img
                      src={project.image}
                      alt={project.title}
                      loading={index < 3 ? "eager" : "lazy"}
                      decoding="async"
                      style={{ objectPosition: project.imagePosition ?? "center" }}
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                      className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out ${
                        isActive ? "scale-[1.04]" : "scale-100"
                      }`}
                    />
                  )}

                  {/* Desktop Circular Cursor Pill (no backdrop-filter so hardware <video> overlays stay 60fps!) */}
                  {!isMobileViewport && project.id !== "feed-panda" && (
                    <div
                      ref={mediaCursorRef}
                      aria-hidden="true"
                      className={`hidden lg:flex pointer-events-none absolute top-0 left-0 z-30 w-[72px] h-[72px] rounded-full items-center justify-center border border-white/25 bg-zinc-950/80 text-white text-[9px] font-mono uppercase tracking-[0.14em] transition-opacity duration-150 shadow-xl ${
                        mediaHovered ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      Open ↗
                    </div>
                  )}

                  {hasDesktopVideo && (
                    <video
                      ref={videoRef}
                      src={project.video}
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      onLoadedData={() => setVideoReady(true)}
                      onPlaying={() => setVideoReady(true)}
                      onError={(e) => {
                        setVideoReady(false);
                        e.currentTarget.style.display = "none";
                      }}
                      style={{ transform: "translateZ(0)" }}
                      className={`absolute inset-0 w-full h-full object-cover z-10 pointer-events-none transition-opacity duration-200 ease-out ${
                        localHovered && videoReady ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  )}

                  {/* Feed Panda Playable CTA */}
                  {project.id === "feed-panda" && (
                    <div
                      className={`absolute inset-0 flex items-end justify-end p-3.5 lg:p-4 pointer-events-none transition-opacity duration-200 z-20 ${
                        isMobileViewport ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetEmbedId(project.id);
                          posthog.capture("playable_demo_started", { project_id: project.id });
                        }}
                        className={`pointer-events-auto px-4 py-2 lg:px-5 lg:py-2.5 border rounded-full text-[10px] tracking-widest font-mono uppercase active:scale-95 shadow-md ${
                          isLight
                            ? "border-zinc-300 text-zinc-900 bg-white/95"
                            : "border-zinc-700 text-white bg-[#09090b]/95"
                        }`}
                      >
                        ▶ Play Live Demo
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Description & Technical Metadata */}
            <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-7 md:p-10">
              <div>
                <div className="flex justify-between items-center mb-2.5 sm:mb-4">
                  <span
                    className={`text-[10px] font-mono tracking-widest uppercase transition-colors duration-200 ${
                      isActive ? "" : (isLight ? "text-zinc-400" : "text-orange-200/50")
                    }`}
                    style={{ color: isActive ? project.backgroundColor : undefined }}
                  >
                    PROJECT {cardNumber} / {String(total).padStart(2, "0")}
                  </span>
                </div>

                <h3
                  className="text-2xl sm:text-3xl md:text-4xl font-serif leading-tight mb-2.5 sm:mb-4 transition-colors duration-200"
                  style={{ color: isActive ? project.backgroundColor : undefined }}
                >
                  {project.title}
                </h3>

                <p className={`text-xs md:text-sm leading-relaxed mb-4 sm:mb-6 ${
                  isLight ? "text-zinc-600" : "text-stone-300"
                }`}>
                  {project.description}
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-5 sm:mb-8">
                  {project.tech.map((t) => (
                    <span
                      key={t}
                      className={`text-[9px] tracking-widest uppercase border px-2.5 sm:px-3 py-1 rounded-full ${
                        isLight
                          ? "border-zinc-200 text-zinc-600 bg-zinc-50"
                          : "border-stone-800 text-stone-400 bg-white/5"
                      }`}
                      style={{
                        borderColor: isActive ? `${project.backgroundColor}55` : undefined,
                        color: isActive ? project.backgroundColor : undefined,
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div
                  className="flex items-center space-x-2 text-[10px] tracking-[0.3em] uppercase font-bold border-b w-fit pb-1 transition-colors duration-200"
                  style={{
                    color: isActive ? project.backgroundColor : (isLight ? "#000000" : "#ffffff"),
                    borderColor: isActive ? project.backgroundColor : (isLight ? "#000000" : "#ffffff"),
                  }}
                >
                  <span>Launch Artifact</span>
                  <span className={`transform transition-transform duration-200 ${isActive ? "translate-x-1" : ""}`}>→</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export interface ProjectShowcaseProps {
  getScrollEl: () => HTMLElement | null;
}

export default function ProjectShowcase({ getScrollEl }: ProjectShowcaseProps) {
  const { theme } = usePortfolio();

  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [sectionInView, setSectionInView] = useState<boolean>(false);
  const [isAllModalOpen, setIsAllModalOpen] = useState<boolean>(false);
  const [viewedIds, setViewedIds] = useState<Set<string>>(readViewedIds);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  const sectionRef = useRef<HTMLElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const focusedIdxRef = useRef(0);
  const sectionInViewRef = useRef(false);

  const registerSlotRef = useCallback((index: number, el: HTMLDivElement | null) => {
    slotRefs.current[index] = el;
  }, []);

  const registerWrapRef = useCallback((index: number, el: HTMLDivElement | null) => {
    wrapRefs.current[index] = el;
  }, []);

  useEffect(() => {
    const check = () => setIsMobileViewport(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  // MOBILE: Pure browser-native IntersectionObserver (ZERO JS scroll-loop, ZERO layout reads per frame!)
  useEffect(() => {
    if (!isMobileViewport) return;
    const sec = sectionRef.current;
    if (!sec) return;

    const secObs = new IntersectionObserver(
      ([entry]) => {
        const inView = entry.isIntersecting;
        if (sectionInViewRef.current !== inView) {
          sectionInViewRef.current = inView;
          setSectionInView(inView);
        }
      },
      { threshold: 0.02 }
    );
    secObs.observe(sec);

    const cardObs = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= bestRatio) {
            bestRatio = e.intersectionRatio;
            bestIdx = Number((e.target as HTMLElement).dataset.idx);
          }
        }
        if (bestIdx >= 0 && focusedIdxRef.current !== bestIdx) {
          focusedIdxRef.current = bestIdx;
          setFocusedIndex(bestIdx);
        }
      },
      { rootMargin: "-25% 0px -25% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    slotRefs.current.forEach((el, i) => {
      if (!el) return;
      el.dataset.idx = String(i);
      cardObs.observe(el);
    });

    return () => {
      secObs.disconnect();
      cardObs.disconnect();
    };
  }, [isMobileViewport]);

  // DESKTOP: Lightweight batched read-then-write scroll sync for sticky deck scale & Gaussian minimap
  useEffect(() => {
    if (isMobileViewport) return;
    const scrollEl = getScrollEl();
    if (!scrollEl) return;

    let rafId = 0;
    let settleUntil = 0;
    const n = projects.length;
    const slotTops = new Float32Array(n);

    const updateDesktop = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;
      const stickyTop = 112;

      const sec = sectionRef.current;
      let inView = false;
      if (sec) {
        const sRect = sec.getBoundingClientRect();
        inView = sRect.top < vh * 0.62 && sRect.bottom > vh * 0.35;
      }

      let activeIdx = 0;
      for (let i = 0; i < n; i++) {
        const slot = slotRefs.current[i];
        const top = slot ? slot.getBoundingClientRect().top : 99999;
        slotTops[i] = top;
        if (top <= vh * 0.52) activeIdx = i;
      }

      if (sectionInViewRef.current !== inView) {
        sectionInViewRef.current = inView;
        setSectionInView(inView);
      }
      if (focusedIdxRef.current !== activeIdx) {
        focusedIdxRef.current = activeIdx;
        setFocusedIndex(activeIdx);
      }

      if (inView) {
        for (let i = 0; i < n; i++) {
          if (Math.abs(i - activeIdx) > 2) continue;
          const wrap = wrapRefs.current[i];
          if (!wrap) continue;
          const nextTop = i + 1 < n ? slotTops[i + 1] : vh * 2;
          const cover = Math.max(0, Math.min(1, 1 - (nextTop - stickyTop) / (vh * 0.65)));
          const sc = 1 - cover * 0.045;
          wrap.style.transform = cover > 0.005 ? `scale(${sc.toFixed(4)})` : "";
        }
      }

      if (performance.now() < settleUntil) {
        rafId = requestAnimationFrame(updateDesktop);
      }
    };

    const schedule = () => {
      settleUntil = performance.now() + 450;
      if (!rafId) rafId = requestAnimationFrame(updateDesktop);
    };

    updateDesktop();
    scrollEl.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      scrollEl.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [isMobileViewport, getScrollEl]);

  const markProjectViewed = useCallback((id: string) => {
    setViewedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try {
        window.localStorage.setItem(VIEWED_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  }, []);

  const handleCardClick = useCallback((project: Project) => {
    markProjectViewed(project.id);
    setActiveEmbedId((curr) => {
      if (curr === project.id) return curr;
      posthog.capture("project_card_clicked", { project_id: project.id, link: project.link });
      window.open(project.link, "_blank", "noopener,noreferrer");
      return curr;
    });
  }, [markProjectViewed]);

  const handleJumpToProject = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(projects.length - 1, index));
    const scrollEl = getScrollEl();
    const slot = slotRefs.current[clamped];
    if (!scrollEl || !slot) return;

    const topOffset = window.innerWidth < 768 ? 20 : 112;
    const targetTop = Math.max(0, getOffsetTopRelativeTo(slot, scrollEl) - topOffset);
    scrollEl.scrollTo({ top: targetTop, behavior: "smooth" });
    focusedIdxRef.current = clamped;
    setFocusedIndex(clamped);
    posthog.capture("project_minimap_jump", { project_id: projects[clamped].id, index: clamped });
  }, [getScrollEl]);

  const isLight = theme === "light";
  const focusedProjectId = isMobileViewport
    ? projects[focusedIndex]?.id
    : (sectionInView ? projects[focusedIndex]?.id : null);

  const sectionBgColor = isLight ? "#FAF6F0" : "#09090b";
  const strokeColor = isLight ? "rgba(24, 24, 27, 0.11)" : "rgba(255, 255, 255, 0.10)";

  return (
    <section
      id="projects-showcase"
      ref={sectionRef}
      style={{ backgroundColor: sectionBgColor }}
      className={`w-full pointer-events-auto relative overflow-x-clip ${
        isLight ? "text-black" : "text-white border-t border-zinc-900"
      }`}
    >
      {/* Clean static architectural dot-grid & vertical hairline rails (zero continuous GPU animation!) */}
      {!isMobileViewport && (
        <>
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0"
            style={{
              backgroundImage: isLight
                ? "radial-gradient(rgba(24, 24, 27, 0.11) 1px, transparent 1px)"
                : "radial-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />
          <div aria-hidden="true" className="hidden md:block pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute top-16 bottom-16 left-8 lg:left-14 w-px"
              style={{
                background: `linear-gradient(to bottom, transparent, ${strokeColor} 10%, ${strokeColor} 90%, transparent)`,
              }}
            />
            <div
              className="absolute top-16 bottom-16 right-8 lg:right-14 w-px"
              style={{
                background: `linear-gradient(to bottom, transparent, ${strokeColor} 10%, ${strokeColor} 90%, transparent)`,
              }}
            />
          </div>
        </>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 py-14 md:py-24 relative z-10">
        <header className="mb-10 md:mb-20 text-center max-w-2xl mx-auto">
          <span
            className={`text-[11px] tracking-[0.4em] uppercase font-bold mb-2.5 block ${
              isLight ? "text-zinc-400" : "text-orange-200/50"
            }`}
          >
            Curated Work Showcase
          </span>
          <h2
            className={`text-3xl sm:text-4xl md:text-6xl font-serif italic mb-3.5 ${
              isLight ? "text-black" : "text-white"
            }`}
          >
            Digital Artifacts & Experiences
          </h2>
          <p
            className={`text-[11px] md:text-sm font-mono uppercase tracking-widest mb-5 ${
              isLight ? "text-zinc-500" : "text-stone-400"
            }`}
          >
            {isMobileViewport ? "Tap any card to launch live 3D" : "↓ Scroll down to unstack the deck"}
          </p>

          <button
            type="button"
            onClick={() => {
              setIsAllModalOpen(true);
              posthog.capture("all_projects_modal_opened", { source: "header" });
            }}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-[10px] font-mono uppercase tracking-[0.18em] transition-transform duration-150 active:scale-95 ${
              isLight
                ? "bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-900 hover:text-white shadow-sm"
                : "bg-white/5 border-white/15 text-white/85 hover:bg-white hover:text-black"
            }`}
          >
            <span>Browse All Projects</span>
            <span className="opacity-55">({projects.length})</span>
          </button>
        </header>

        {/* Mobile: clean vertical flow with content-visibility:auto; Desktop: sticky stacked deck */}
        <div className="relative pb-24 md:pb-32">
          {projects.map((project, index) => (
            <StackCard
              key={project.id}
              project={project}
              index={index}
              total={projects.length}
              isLight={isLight}
              isMobileViewport={isMobileViewport}
              isEmbedActive={activeEmbedId === project.id}
              isFocused={focusedProjectId === project.id}
              isViewed={viewedIds.has(project.id)}
              registerSlotRef={registerSlotRef}
              registerWrapRef={registerWrapRef}
              onSetEmbedId={setActiveEmbedId}
              onCardClick={handleCardClick}
            />
          ))}
        </div>
      </div>

      {/* Portal-mounted Desktop Gaussian Minimap & Mobile Snappy Bottom Pill */}
      <ShowcaseMinimap
        visible={sectionInView && !isAllModalOpen}
        projects={projects}
        activeIndex={focusedIndex}
        viewedIds={viewedIds}
        isLight={isLight}
        onSelectIndex={handleJumpToProject}
        onOpenAll={() => {
          setIsAllModalOpen(true);
          posthog.capture("all_projects_modal_opened", { source: "minimap" });
        }}
      />

      {/* Lazy-loaded Searchable & Filterable All Projects Directory Modal */}
      {isAllModalOpen && (
        <Suspense fallback={null}>
          <AllProjectsModal
            open={isAllModalOpen}
            onClose={() => setIsAllModalOpen(false)}
            projects={projects}
            viewedIds={viewedIds}
            isLight={isLight}
            onLaunch={handleCardClick}
            onJumpToCard={handleJumpToProject}
          />
        </Suspense>
      )}
    </section>
  );
}

// Mobile wrapper (native overflow-y-auto scroll container — zero WebGL/Three.js bundle!)
export function MobileProjectShowcase({ scrollContainerRef }: { scrollContainerRef: RefObject<HTMLDivElement> }) {
  const getScrollEl = useCallback(() => scrollContainerRef.current, [scrollContainerRef]);
  return <ProjectShowcase getScrollEl={getScrollEl} />;
}
