import { useState, useRef, useEffect } from "react";
import { Search, Globe, X, ChevronRight } from "lucide-react";
import SearchResults from "./SearchResults";

// Compass SVG icon
function CompassIcon({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <polygon
        points="12,4 14,12 12,10 10,12"
        fill="#f59e0b"
        stroke="#f59e0b"
        strokeWidth="0.5"
      />
      <polygon
        points="12,20 10,12 12,14 14,12"
        fill="#6b7280"
        stroke="#6b7280"
        strokeWidth="0.5"
      />
      <line x1="12" y1="2" x2="12" y2="4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="20" x2="12" y2="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="2" y1="12" x2="4" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="20" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// Apple VisionOS-inspired futuristic blue frosted-glass pill styling
const GLASS_PILL_CLASS =
  "futuristic-blue-glass hover:border-sky-300/60 shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-all duration-200";

// Interactive breadcrumb path with chevron separators & active location glow
function BreadcrumbsList({ selectedProvince, selectedDistrict, onBreadcrumbClick }) {
  const normProv = selectedProvince ? selectedProvince.replace(/ Province$/, "") + " Province" : null;
  const normDist = selectedDistrict ? selectedDistrict.replace(/ District$/, "") + " District" : null;

  const segments = [
    { label: "Sri Lanka", level: "home", isLast: !normProv && !normDist },
    ...(normProv ? [{ label: normProv, level: "province", isLast: !normDist }] : []),
    ...(normDist ? [{ label: normDist, level: "district", isLast: true }] : []),
  ];

  return (
    <nav className="flex items-center gap-1.5 whitespace-nowrap overflow-x-auto no-scrollbar" aria-label="Breadcrumb">
      {segments.map((seg, i) => (
        <span key={seg.level} className="flex items-center gap-1.5">
          {i > 0 && (
            <ChevronRight size={13} className="text-white/40 shrink-0 select-none" />
          )}
          {seg.isLast ? (
            <span
              className="text-amber-400 font-semibold tracking-wide drop-shadow-[0_0_8px_rgba(245,158,11,0.5)] select-none px-1"
              aria-current="location"
            >
              {seg.label}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onBreadcrumbClick?.(seg.level)}
              className="text-white/75 hover:text-amber-300 font-medium transition-colors duration-150 px-1 py-0.5 rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 cursor-pointer"
            >
              {seg.label}
            </button>
          )}
        </span>
      ))}
    </nav>
  );
}

export default function TopNav({
  selectedProvince,
  selectedDistrict,
  onBreadcrumbClick,
  onSearch,
  onSelectDestination,
  onReset,
  destinations = [],
  tripStopCount = 0,
  onToggleTrip,
}) {
  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);

  // Filter destinations for search results (max 8) — English fields only.
  const q = query.trim().toLowerCase();
  const searchResults =
    q.length > 1
      ? destinations
          .map((d) => {
            if (d.name.toLowerCase().includes(q)) return [0, d];
            const other = [
              d.district,
              d.province,
              d.category,
              d.subcategory,
              ...(Array.isArray(d.tags) ? d.tags : []),
              d.tagline,
              d.description,
            ].some((field) => field && field.toLowerCase().includes(q));
            return other ? [1, d] : null;
          })
          .filter(Boolean)
          .sort((a, b) => a[0] - b[0])
          .map(([, d]) => d)
          .slice(0, 8)
      : [];

  function handleSearchChange(e) {
    const val = e.target.value;
    setQuery(val);
    onSearch?.(val);
    setShowResults(val.trim().length > 1);
  }

  function handleClearSearch() {
    setQuery("");
    onSearch?.("");
    setShowResults(false);
  }

  function handleSelectResult(destination) {
    setQuery(destination.name);
    setShowResults(false);
    onSearch?.("");
    if (onSelectDestination) onSelectDestination(destination);
    else onSearch?.(destination.name);
  }

  function handleReset() {
    setQuery("");
    onSearch?.("");
    setShowResults(false);
    onReset?.();
  }

  // Close results on outside click
  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="fixed top-5 left-5 right-5 z-40 flex items-center justify-between gap-4 pointer-events-none">
      {/* LEFT PILL: Brand capsule (h-11 sm:h-12) */}
      <button
        type="button"
        onClick={handleReset}
        className={`h-11 sm:h-12 pl-1.5 pr-3.5 sm:pr-4 rounded-full flex items-center gap-2.5 shrink-0 pointer-events-auto select-none group cursor-pointer ${GLASS_PILL_CLASS}`}
        aria-label="GoCeylon - Reset to island overview"
        title="GoCeylon (Reset overview)"
      >
        <img
          src="/logo.png"
          alt="GoCeylon Logo"
          className="h-10 w-10 rounded-full object-contain transition-transform hover:scale-105 border border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.4)] shrink-0"
        />
        <div className="flex flex-col text-left justify-center">
          <span className="text-sm sm:text-base font-black tracking-wider uppercase flex items-center leading-none">
            <span className="text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]">Go</span>
            <span className="text-cyan-300 drop-shadow-[0_0_10px_rgba(6,182,212,0.6)]">Ceylon</span>
          </span>
          <span className="hidden sm:inline-block text-[8.5px] tracking-[0.22em] text-cyan-200/70 font-bold uppercase mt-1 leading-none">
            Travel & Route Guide
          </span>
        </div>
      </button>

      {/* CENTER PILL: Interactive Breadcrumb (h-11, Desktop >= md) */}
      <div
        className={`h-11 px-4 rounded-full hidden md:flex items-center gap-2 text-xs sm:text-sm pointer-events-auto ${GLASS_PILL_CLASS}`}
      >
        <BreadcrumbsList
          selectedProvince={selectedProvince}
          selectedDistrict={selectedDistrict}
          onBreadcrumbClick={onBreadcrumbClick}
        />
      </div>

      {/* RIGHT PILL: Search & Globe Reset capsule (h-11, prevents viewport overflow) */}
      <div
        ref={searchRef}
        className={`relative h-11 px-3.5 rounded-full flex items-center gap-2 shrink-0 pointer-events-auto max-w-[calc(100vw-2.5rem)] sm:max-w-none ${GLASS_PILL_CLASS}`}
      >
        <Search size={15} className="text-white/50 shrink-0 pointer-events-none ml-0.5" />
        <input
          type="text"
          value={query}
          onChange={handleSearchChange}
          onFocus={() => query.trim().length > 1 && setShowResults(true)}
          placeholder="Search destinations..."
          className="bg-transparent text-sm text-white placeholder-slate-300/70 focus:outline-none w-28 sm:w-44 transition-all duration-200"
          aria-label="Search destinations"
        />
        {query && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="p-1 rounded-full text-white/40 hover:text-white/90 hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Clear search"
          >
            <X size={13} />
          </button>
        )}
        <button
          type="button"
          onClick={handleReset}
          title="Reset map to island overview"
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white/70 hover:text-amber-400 active:scale-95 shrink-0 cursor-pointer"
          aria-label="Reset map to full view"
        >
          <Globe size={15} />
        </button>

        {/* Search results dropdown */}
        {showResults && searchResults.length > 0 && (
          <SearchResults
            results={searchResults}
            query={query}
            onSelect={handleSelectResult}
            onClose={() => setShowResults(false)}
          />
        )}
      </div>
    </header>
  );
}
