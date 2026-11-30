import { useEffect, useRef } from "react";
import {
  Landmark,
  Mountain,
  Waves,
  Droplets,
  PawPrint,
  Sparkles,
  MapPin,
} from "lucide-react";
import { SurfingIcon } from "../explorer/CategoryIcon";

const CATEGORY_ICONS = {
  Heritage: Landmark,
  "Mountains & Mist": Mountain,
  "Beaches & Surf": Waves,
  Waterfalls: Droplets,
  "Wildlife & Safari": PawPrint,
  "Hidden Gems": Sparkles,
};

function getCategoryIcon(category, size = 14) {
  const Icon = CATEGORY_ICONS[category] || MapPin;
  return <Icon size={size} />;
}

function HighlightText({ text, query }) {
  if (!query) return <span>{text}</span>;
  const parts = text.split(new RegExp(`(${query})`, "gi"));
  return (
    <span>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} className="bg-amber-400/30 text-amber-300 rounded px-0.5">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}

export default function SearchResults({ results, query, onSelect, onClose }) {
  const ref = useRef(null);

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!results || results.length === 0) return null;

  return (
    <div
      ref={ref}
      className="absolute top-full right-0 mt-2 w-72 md:w-80 rounded-xl overflow-hidden z-[9999] futuristic-blue-glass shadow-2xl"
      role="listbox"
      aria-label="Search results"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-sky-400/20">
        <p className="text-xs text-sky-200/70 font-medium">
          {results.length} destination{results.length !== 1 ? "s" : ""} found
        </p>
      </div>

      {/* Results */}
      <ul className="max-h-80 overflow-y-auto scrollbar-cyan">
        {results.map((dest, i) => {
          const isSurfing =
            dest.subcategory === "Surfing" ||
            dest.tags?.includes("surfing") ||
            /surf/i.test(dest.name);

          return (
            <li key={dest.id || i}>
              <button
                className="w-full flex items-start gap-3 px-3 py-2.5 hover:bg-sky-400/15 transition-colors duration-150 group text-left cursor-pointer"
                onClick={() => onSelect?.(dest)}
                role="option"
              >
                {/* Category icon badge */}
                <div
                  className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center mt-0.5"
                  style={{
                    background: isSurfing ? "rgba(6, 182, 212, 0.2)" : "rgba(245, 158, 11, 0.12)",
                    border: isSurfing ? "1px solid rgba(6, 182, 212, 0.45)" : "1px solid rgba(245, 158, 11, 0.25)",
                  }}
                >
                  <span className={isSurfing ? "text-cyan-300" : "text-amber-400"}>
                    {isSurfing ? <SurfingIcon size={15} /> : getCategoryIcon(dest.category, 14)}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white/90 group-hover:text-amber-300 transition-colors truncate">
                    <HighlightText text={dest.name} query={query} />
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs text-white/40 truncate">
                      {dest.province}
                      {dest.district ? ` · ${dest.district}` : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {dest.category && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium"
                        style={{
                          background: "rgba(245, 158, 11, 0.08)",
                          color: "rgba(245, 158, 11, 0.8)",
                          border: "1px solid rgba(245, 158, 11, 0.15)",
                        }}
                      >
                        {dest.category}
                      </span>
                    )}
                    {isSurfing && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-cyan-300 bg-cyan-400/20 border border-cyan-400/40"
                      >
                        <SurfingIcon size={10} />
                        Surfing
                      </span>
                    )}
                  </div>
                </div>

              {/* Rating */}
              {dest.rating && (
                <span className="shrink-0 mt-0.5 text-xs font-bold text-amber-400">★ {dest.rating}</span>
              )}
              {/* Arrow indicator */}
              <span className="shrink-0 text-white/20 group-hover:text-amber-400 transition-colors mt-1 text-xs">
                →
              </span>
            </button>
            {i < results.length - 1 && (
              <div className="mx-3 h-px bg-white/5" />
            )}
          </li>
          );
        })}
      </ul>

      {/* Footer hint */}
      <div className="px-3 py-2 border-t border-white/5">
        <p className="text-[10px] text-white/25 text-center">
          Click to explore on map · Esc to close
        </p>
      </div>
    </div>
  );
}
