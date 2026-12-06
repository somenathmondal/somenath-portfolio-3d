import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Project } from "../data/projects";

interface AllProjectsModalProps {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  viewedIds: Set<string>;
  isLight: boolean;
  onLaunch: (project: Project) => void;
  onJumpToCard: (index: number) => void;
}

const FILTER_TAGS = ["All", "Three.js", "WebGL", "GSAP", "AR/XR", "React", "Shaders"];

export default function AllProjectsModal({
  open,
  onClose,
  projects,
  viewedIds,
  isLight,
  onLaunch,
  onJumpToCard,
}: AllProjectsModalProps) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length };
    FILTER_TAGS.slice(1).forEach((tag) => {
      counts[tag] = projects.filter((p) =>
        p.tech.some((t) => t.toLowerCase().includes(tag.toLowerCase().replace("shaders", "shader")) || (tag === "Shaders" && t.toLowerCase().includes("glsl")))
      ).length;
    });
    return counts;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .map((project, originalIndex) => ({ project, originalIndex }))
      .filter(({ project }) => {
        const matchesTag =
          activeFilter === "All" ||
          project.tech.some((t) => {
            const tl = t.toLowerCase();
            if (activeFilter === "Shaders") return tl.includes("shader") || tl.includes("glsl") || tl.includes("post-processing");
            return tl.includes(activeFilter.toLowerCase());
          });
        if (!matchesTag) return false;
        if (!q) return true;
        return (
          project.title.toLowerCase().includes(q) ||
          project.description.toLowerCase().includes(q) ||
          project.tech.some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [projects, query, activeFilter]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="All projects directory"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className={`fixed inset-0 z-[90] flex flex-col overflow-hidden pointer-events-auto ${
            isLight ? "bg-[#FAF6F0] md:bg-[#FAF6F0]/92 md:backdrop-blur-2xl text-zinc-950" : "bg-[#07070a] md:bg-[#07070a]/92 md:backdrop-blur-2xl text-white"
          }`}
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 18, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl mx-auto flex flex-col h-full px-4 sm:px-8 pt-5 sm:pt-8 pb-6"
            style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}
          >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <p className={`text-[10px] font-mono tracking-[0.28em] uppercase mb-1 ${
                  isLight ? "text-zinc-500" : "text-orange-200/60"
                }`}>
                  Complete Archive
                </p>
                <h2 className="text-2xl sm:text-4xl font-serif italic leading-none">
                  All Projects <span className="opacity-45 not-italic text-lg sm:text-2xl font-mono">({filtered.length})</span>
                </h2>
              </div>

              <button
                onClick={onClose}
                aria-label="Close all projects directory"
                className={`w-10 h-10 rounded-full border flex items-center justify-center text-sm font-mono transition-transform duration-150 active:scale-90 ${
                  isLight
                    ? "border-zinc-300 bg-white/80 text-zinc-800 hover:bg-zinc-900 hover:text-white"
                    : "border-white/15 bg-white/5 text-white/80 hover:bg-white hover:text-black"
                }`}
              >
                ✕
              </button>
            </div>

            {/* Search + Horizontally Scrollable Filter Chips */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
              <div className="relative sm:w-72 flex-shrink-0">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search projects or tech…"
                  className={`w-full rounded-full px-4 py-2.5 text-xs font-mono border outline-none transition-colors ${
                    isLight
                      ? "bg-white/90 border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900"
                      : "bg-white/5 border-white/15 text-white placeholder:text-white/40 focus:border-white/50"
                  }`}
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {FILTER_TAGS.map((tag) => {
                  const active = activeFilter === tag;
                  return (
                    <button
                      key={tag}
                      onClick={() => setActiveFilter(tag)}
                      className={`flex-shrink-0 px-3.5 py-2 rounded-full text-[10px] font-mono uppercase tracking-[0.14em] border transition-all duration-200 active:scale-95 ${
                        active
                          ? (isLight ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-black border-white font-semibold")
                          : (isLight
                              ? "bg-white/70 text-zinc-600 border-zinc-200 hover:border-zinc-400"
                              : "bg-white/5 text-white/65 border-white/10 hover:border-white/30 hover:text-white")
                      }`}
                    >
                      {tag}
                      <span className="ml-1.5 opacity-55">{filterCounts[tag] ?? 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Project Card Grid */}
            <div className="flex-1 overflow-y-auto overscroll-contain no-scrollbar pb-8">
              {filtered.length === 0 ? (
                <div className={`py-20 text-center font-mono text-xs uppercase tracking-widest ${
                  isLight ? "text-zinc-400" : "text-white/45"
                }`}>
                  No projects match &ldquo;{query}&rdquo;
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filtered.map(({ project, originalIndex }) => {
                    const isViewed = viewedIds.has(project.id);
                    const num = String(originalIndex + 1).padStart(2, "0");
                    return (
                      <div
                        key={project.id}
                        onClick={() => onLaunch(project)}
                        className={`group relative rounded-2xl overflow-hidden border cursor-pointer transition-all duration-300 flex flex-col ${
                          isLight
                            ? "bg-white border-zinc-200/90 hover:border-zinc-400 shadow-sm hover:shadow-lg"
                            : "bg-zinc-900/80 border-white/10 hover:border-white/25 shadow-lg"
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                          {project.image && (
                            <img
                              src={project.image}
                              alt={project.title}
                              loading="lazy"
                              decoding="async"
                              style={{ objectPosition: project.imagePosition ?? "center" }}
                              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 pointer-events-none"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono tracking-widest uppercase bg-black/55 text-white/90 backdrop-blur-md border border-white/15">
                            {num}
                          </span>
                          {isViewed && (
                            <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono tracking-widest uppercase bg-emerald-600/85 text-white backdrop-blur-md border border-emerald-300/30">
                              ✓ Viewed
                            </span>
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute bottom-0 inset-x-0 h-[2px]"
                            style={{ background: `linear-gradient(90deg, transparent, ${project.backgroundColor}, transparent)` }}
                          />
                        </div>

                        <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                          <div>
                            <h3 className="font-serif text-xl leading-snug mb-1.5 group-hover:opacity-90">
                              {project.title}
                            </h3>
                            <p className={`text-xs leading-relaxed line-clamp-2 ${
                              isLight ? "text-zinc-600" : "text-stone-400"
                            }`}>
                              {project.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap gap-1">
                              {project.tech.slice(0, 3).map((t) => (
                                <span
                                  key={t}
                                  className={`text-[8.5px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                    isLight ? "border-zinc-200 text-zinc-600 bg-zinc-50" : "border-white/10 text-stone-400 bg-white/5"
                                  }`}
                                >
                                  {t}
                                </span>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                                onJumpToCard(originalIndex);
                              }}
                              className={`flex-shrink-0 text-[9px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full border transition-colors ${
                                isLight
                                  ? "border-zinc-300 text-zinc-700 hover:bg-zinc-900 hover:text-white"
                                  : "border-white/15 text-white/75 hover:bg-white hover:text-black"
                              }`}
                            >
                              Focus ↓
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
