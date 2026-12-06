import { useState, memo } from "react";
import { createPortal } from "react-dom";
import { Project } from "../data/projects";

interface ShowcaseMinimapProps {
  visible: boolean;
  projects: Project[];
  activeIndex: number;
  viewedIds: Set<string>;
  isLight: boolean;
  onSelectIndex: (index: number) => void;
  onOpenAll: () => void;
}

const ShowcaseMinimap = memo(function ShowcaseMinimap({
  visible,
  projects,
  activeIndex,
  viewedIds,
  isLight,
  onSelectIndex,
  onOpenAll,
}: ShowcaseMinimapProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (typeof document === "undefined") return null;

  const activeProject = projects[activeIndex] || projects[0];
  const hoveredProject = hoveredIdx !== null ? projects[hoveredIdx] : null;
  const accent = activeProject?.backgroundColor || "#02748e";

  return createPortal(
    <>
      {/* DESKTOP: Anderson-style Gaussian-Wave Right-Edge Minimap Rail */}
      <aside
        aria-label="Project minimap navigation"
        className={`hidden md:flex fixed right-4 top-1/2 -translate-y-1/2 z-[55] flex-col items-end gap-3 transition-opacity duration-250 ${
          visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <div
          className={`pointer-events-none fixed right-16 top-1/2 -translate-y-1/2 w-52 rounded-2xl overflow-hidden border transition-all duration-200 ${
            hoveredProject ? "opacity-100 translate-x-0 scale-100" : "opacity-0 translate-x-3 scale-95"
          } ${
            isLight
              ? "bg-white/95 border-zinc-200 text-zinc-900 shadow-2xl"
              : "bg-[#0d0e14]/95 border-white/15 text-white shadow-2xl"
          }`}
        >
          {hoveredProject && (
            <>
              <div className="relative h-24 w-full bg-zinc-950 overflow-hidden">
                {hoveredProject.image && (
                  <img
                    src={hoveredProject.image}
                    alt={hoveredProject.title}
                    style={{ objectPosition: hoveredProject.imagePosition ?? "center" }}
                    className="w-full h-full object-cover"
                  />
                )}
                {viewedIds.has(hoveredProject.id) && (
                  <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full text-[8px] font-mono uppercase tracking-wider bg-emerald-600 text-white">
                    ✓ Viewed
                  </span>
                )}
              </div>
              <div className="px-3 py-2.5">
                <div
                  className="text-[9px] font-mono uppercase tracking-[0.2em] mb-0.5"
                  style={{ color: hoveredProject.backgroundColor }}
                >
                  {String((hoveredIdx ?? 0) + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
                </div>
                <div className="font-serif text-base leading-tight truncate">
                  {hoveredProject.title}
                </div>
              </div>
            </>
          )}
        </div>

        <div
          className={`flex flex-col items-end py-3 px-2 rounded-2xl border ${
            isLight
              ? "bg-white/90 border-zinc-200/90 shadow-lg"
              : "bg-zinc-950/85 border-white/10 shadow-xl"
          }`}
        >
          {projects.map((p, i) => {
            const isActive = i === activeIndex;
            const dist = hoveredIdx !== null ? Math.abs(i - hoveredIdx) : 99;
            const gaussian = hoveredIdx !== null ? Math.exp(-(dist * dist) / 3.2) : 0;
            const barWidth = Math.round((isActive ? 22 : 12) + gaussian * 20);

            return (
              <button
                key={p.id}
                type="button"
                aria-label={`Jump to ${p.title}`}
                onMouseEnter={() => setHoveredIdx(i)}
                onClick={() => onSelectIndex(i)}
                className="group py-1.5 pl-3 pr-1 flex items-center justify-end cursor-pointer focus:outline-none"
              >
                <span
                  className="block rounded-full transition-all duration-150 ease-out"
                  style={{
                    width: `${barWidth}px`,
                    height: isActive || dist === 0 ? "3px" : "2px",
                    backgroundColor: isActive || dist === 0
                      ? p.backgroundColor
                      : (isLight ? "rgba(24,24,27,0.28)" : "rgba(255,255,255,0.32)"),
                  }}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenAll}
          aria-label="Open all projects directory"
          className={`px-2.5 py-1.5 rounded-full border text-[9px] font-mono uppercase tracking-[0.16em] transition-transform duration-150 active:scale-95 ${
            isLight
              ? "bg-white/95 border-zinc-200 text-zinc-800 hover:bg-zinc-900 hover:text-white shadow-md"
              : "bg-zinc-950/90 border-white/15 text-white/85 hover:bg-white hover:text-black shadow-lg"
          }`}
        >
          All · {projects.length}
        </button>
      </aside>

      {/* MOBILE: Snappy Zero-Blur Bottom Progress Pill + Prev/Next Stepper */}
      <nav
        aria-label="Mobile project navigator"
        className={`flex md:hidden fixed left-3 right-3 z-[55] max-w-[380px] mx-auto items-center justify-between gap-2 px-2.5 py-1.5 rounded-full border transition-all duration-200 ${
          visible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-6 pointer-events-none"
        } ${
          isLight
            ? "bg-white/95 border-zinc-200 text-zinc-900 shadow-lg"
            : "bg-[#111218]/95 border-white/15 text-white shadow-xl"
        }`}
        style={{
          bottom: "calc(12px + env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous project"
            disabled={activeIndex <= 0}
            onClick={() => onSelectIndex(Math.max(0, activeIndex - 1))}
            className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-mono active:scale-90 transition-transform disabled:opacity-30 ${
              isLight ? "bg-zinc-100 text-zinc-800" : "bg-white/10 text-white"
            }`}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next project"
            disabled={activeIndex >= projects.length - 1}
            onClick={() => onSelectIndex(Math.min(projects.length - 1, activeIndex + 1))}
            className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-mono active:scale-90 transition-transform disabled:opacity-30 ${
              isLight ? "bg-zinc-100 text-zinc-800" : "bg-white/10 text-white"
            }`}
          >
            ›
          </button>
        </div>

        <div className="flex flex-col items-center justify-center min-w-0 flex-1 px-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono tracking-[0.16em] uppercase mb-1">
            <span style={{ color: accent }} className="font-semibold">
              {String(activeIndex + 1).padStart(2, "0")}
            </span>
            <span className="opacity-35">/</span>
            <span className="opacity-55">{String(projects.length).padStart(2, "0")}</span>
          </div>
          <div className="flex items-center gap-1">
            {projects.map((p, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Jump to ${p.title}`}
                  onClick={() => onSelectIndex(i)}
                  className="py-1 px-0.5 focus:outline-none"
                >
                  <span
                    className="block w-1.5 h-1.5 rounded-full transition-transform duration-150"
                    style={{
                      transform: active ? "scale(1.6)" : "scale(1)",
                      backgroundColor: active
                        ? p.backgroundColor
                        : (isLight ? "rgba(24,24,27,0.22)" : "rgba(255,255,255,0.28)"),
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          aria-label="Browse all projects"
          onClick={onOpenAll}
          className={`h-9 px-3.5 rounded-full text-[9.5px] font-mono uppercase tracking-[0.14em] font-semibold active:scale-90 transition-transform ${
            isLight ? "bg-zinc-900 text-white" : "bg-white text-black"
          }`}
        >
          All
        </button>
      </nav>
    </>,
    document.body
  );
});

export default ShowcaseMinimap;
