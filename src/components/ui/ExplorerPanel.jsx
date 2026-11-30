import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Landmark,
  Mountain,
  Waves,
  Droplets,
  PawPrint,
  Sparkles,
  MapPin,
  Clock,
  TrendingUp,
  Star,
  Trees,
  ArrowUpDown,
  Filter,
  ExternalLink,
  Plus,
  Check,
} from "lucide-react";
import { provinceData, categories } from "../../data/destinationsData";
import { placeUrl } from "../../utils/maps";
import { SurfingIcon } from "../explorer/CategoryIcon";

// ─── Category icon map ───────────────────────────────────────────────────────
const CATEGORY_ICONS = {
  Heritage: Landmark,
  "Mountains & Mist": Mountain,
  "Beaches & Surf": Waves,
  Waterfalls: Droplets,
  "Wildlife & Safari": PawPrint,
  "Hidden Gems": Sparkles,
  "Culture & Parks": Trees,
  Adventure: SurfingIcon,
};

function CategoryIcon({ category, size = 16 }) {
  const Icon = CATEGORY_ICONS[category] || MapPin;
  return <Icon size={size} />;
}

// ─── Difficulty badge ────────────────────────────────────────────────────────
const DIFFICULTY_COLORS = {
  Easy: { bg: "rgba(16,185,129,0.15)", text: "#10b981", border: "rgba(16,185,129,0.3)" },
  Moderate: { bg: "rgba(245,158,11,0.15)", text: "#f59e0b", border: "rgba(245,158,11,0.3)" },
  Challenging: { bg: "rgba(239,68,68,0.15)", text: "#ef4444", border: "rgba(239,68,68,0.3)" },
};

function DifficultyBadge({ difficulty }) {
  const c = DIFFICULTY_COLORS[difficulty] || DIFFICULTY_COLORS.Easy;
  return (
    <span
      className="text-xs font-semibold px-2 py-0.5 rounded-lg"
      style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
    >
      {difficulty}
    </span>
  );
}

// ─── Province Card ───────────────────────────────────────────────────────────
function ProvinceCard({ name, data, isHovered, onHover, onClick }) {
  const count = data?.destinationCount ?? 0;
  const color = data?.color ?? "#f59e0b";

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`cursor-pointer rounded-xl p-3 transition-all duration-200 futuristic-blue-subcard hover:border-sky-300/45 hover:bg-sky-400/15 ${
        isHovered ? "border-sky-300/50 bg-sky-400/20 shadow-[0_0_16px_rgba(56,189,248,0.25)]" : ""
      }`}
      onMouseEnter={() => onHover?.(name)}
      onMouseLeave={() => onHover?.(null)}
      onClick={() => onClick?.(name)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick?.(name)}
      aria-label={`Explore ${name} Province`}
    >
      <div className="flex items-center gap-3">
        {/* Color dot */}
        <div
          className="w-3 h-3 rounded-full shrink-0 shadow-lg"
          style={{ background: color, boxShadow: `0 0 8px ${color}60` }}
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white leading-tight truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            {name} Province
          </p>
          {data?.capital && (
            <p className="text-xs text-sky-200/70 mt-0.5 truncate">
              Capital: {data.capital}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <span className="text-xs font-bold text-amber-400 drop-shadow-sm">{count}</span>
          <p className="text-[10px] text-sky-200/50 leading-tight">places</p>
        </div>
        <ChevronRight size={14} className="text-sky-300/50 shrink-0" />
      </div>
    </motion.div>
  );
}

// ─── District Card ───────────────────────────────────────────────────────────
function DistrictCard({ name, destinations, isHovered, onHover, onClick }) {
  const count = destinations?.length ?? 0;

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`cursor-pointer rounded-xl p-3 transition-all duration-200 futuristic-blue-subcard hover:border-sky-300/45 hover:bg-sky-400/15 ${
        isHovered ? "border-sky-300/50 bg-sky-400/20 shadow-[0_0_16px_rgba(56,189,248,0.25)]" : ""
      }`}
      onMouseEnter={() => onHover?.(name)}
      onMouseLeave={() => onHover?.(null)}
      onClick={() => onClick?.(name)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick?.(name)}
      aria-label={`Explore ${name} District`}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-sky-400/15 border border-sky-300/30 text-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.2)]"
        >
          <MapPin size={14} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{name}</p>
          <p className="text-xs text-sky-200/70 mt-0.5">{count} destination{count !== 1 ? "s" : ""}</p>
        </div>
        <ChevronRight size={14} className="text-sky-300/50 shrink-0" />
      </div>
    </motion.div>
  );
}

// ─── Destination Card ────────────────────────────────────────────────────────
function DestinationCard({
  destination,
  isHovered,
  onHover,
  onClick,
  onAddToTrip,
  tripStops = [],
}) {
  const { name, category, difficulty, estimatedDuration, tagline, rating } = destination;
  const isSurfing =
    destination.subcategory === "Surfing" ||
    destination.tags?.includes("surfing") ||
    /surf/i.test(destination.name);
  const stopIndex = tripStops?.findIndex((s) => s.id === destination.id) ?? -1;
  const inTrip = stopIndex !== -1;

  return (
    <motion.div
      whileHover={{ scale: 1.015, y: -3 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`cursor-pointer rounded-xl p-4 transition-all duration-200 futuristic-blue-subcard hover:border-sky-300/45 hover:bg-sky-400/15 ${
        isHovered ? "border-sky-300/50 bg-sky-400/20 shadow-[0_0_16px_rgba(56,189,248,0.25)]" : ""
      }`}
      onMouseEnter={() => onHover?.(destination)}
      onMouseLeave={() => onHover?.(null)}
      onClick={() => onClick?.(destination)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick?.(destination)}
      aria-label={`View ${name}`}
    >
      {/* Top row: icon + name + rating */}
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isSurfing
              ? "bg-cyan-400/20 border border-cyan-300/45 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.35)]"
              : "bg-sky-400/15 border border-sky-300/30 text-amber-400 shadow-[0_0_10px_rgba(56,189,248,0.2)]"
          }`}
        >
          {isSurfing ? (
            <SurfingIcon size={18} />
          ) : (
            <CategoryIcon category={category} size={16} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-white leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{name}</p>
          {tagline && (
            <p className="text-xs text-sky-100/75 mt-1 line-clamp-2 leading-relaxed">{tagline}</p>
          )}
        </div>
        {/* Star rating badge */}
        {rating && (
          <span
            className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold drop-shadow-sm"
            style={{ background: "rgba(245,158,11,0.2)", color: "#fbbf24", border: "1px solid rgba(245,158,11,0.45)" }}
          >
            <Star size={10} fill="#fbbf24" />
            {rating}
          </span>
        )}
      </div>

      {/* Tags: district + category + surfing badge */}
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        {destination.district && (
          <span
            className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg"
            style={{ background: "rgba(56,189,248,0.12)", color: "#bae6fd", border: "1px solid rgba(125,211,252,0.25)" }}
          >
            <MapPin size={11} className="text-sky-400" />
            {destination.district}
          </span>
        )}
        {category && (
          <span
            className="text-xs font-medium px-2 py-1 rounded-lg"
            style={{ background: "rgba(245,158,11,0.12)", color: "#fcd34d", border: "1px solid rgba(245,158,11,0.3)" }}
          >
            {category}
          </span>
        )}
        {isSurfing && (
          <span
            className="text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm"
            style={{ background: "rgba(6,182,212,0.22)", color: "#67e8f9", border: "1px solid rgba(6,182,212,0.5)" }}
          >
            <SurfingIcon size={12} />
            Surfing
          </span>
        )}
      </div>

      {/* Bottom row: difficulty, duration, Add to Route, Google Maps */}
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        {difficulty && <DifficultyBadge difficulty={difficulty} />}
        {estimatedDuration && (
          <span className="flex items-center gap-1.5 text-xs text-sky-200/70 font-medium">
            <Clock size={11} className="text-sky-300" />
            {estimatedDuration}
          </span>
        )}

        {/* Quick Add to Trip Route button with Stop # confirmation */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddToTrip?.(destination);
          }}
          disabled={inTrip}
          aria-label={inTrip ? `Stop #${stopIndex + 1} in route` : `Add ${name} to trip route`}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
            inTrip
              ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 cursor-default shadow-[0_0_10px_rgba(16,185,129,0.25)]"
              : "bg-amber-400/20 text-amber-300 border border-amber-400/40 hover:bg-amber-400/30 active:scale-95 shadow-[0_0_10px_rgba(245,158,11,0.2)]"
          }`}
        >
          {inTrip ? (
            <>
              <Check size={12} className="text-emerald-400" />
              <span>Stop #{stopIndex + 1}</span>
            </>
          ) : (
            <>
              <Plus size={12} className="text-amber-400" />
              <span>Route</span>
            </>
          )}
        </button>

        <a
          href={placeUrl(destination)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label={`Open ${name} in Google Maps`}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 hover:brightness-125 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
          style={{ background: "rgba(6,182,212,0.18)", color: "#38bdf8", border: "1px solid rgba(56,189,248,0.4)" }}
        >
          Maps
          <ExternalLink size={11} />
        </a>
      </div>
    </motion.div>
  );
}

// ─── Category filter pills ───────────────────────────────────────────────────
function CategoryFilters({ selected, onChange }) {
  const allCategories = ["All", ...(categories || [])];

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
      {allCategories.map((cat) => {
        const isActive = selected === cat;
        return (
          <button
            key={cat}
            onClick={() => onChange?.(cat)}
            className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
              isActive
                ? "bg-amber-400/25 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "bg-sky-400/10 border border-sky-300/25 text-sky-100 hover:bg-sky-400/20 hover:text-white"
            }`}
            aria-pressed={isActive}
          >
            {cat !== "All" && (
              <span className={isActive ? "text-amber-300" : "text-sky-300/80"}>
                <CategoryIcon category={cat} size={11} />
              </span>
            )}
            {cat === "All" ? "All" : cat.split(" ")[0]}
          </button>
        );
      })}
    </div>
  );
}

// ─── Main ExplorerPanel ──────────────────────────────────────────────────────
// Province/District name normalization helpers
function normalizeProvince(name) {
  if (!name) return name;
  return name.replace(/ Province$/, "");
}
function normalizeDistrict(name) {
  if (!name) return name;
  return name.replace(/ District$/, "");
}

export default function ExplorerPanel({
  // drilldown state
  selectedProvince,
  selectedDistrict,
  selectedDestination,
  // datasets
  destinations = [],
  filteredDestinations = [],
  provinceData: pDataProp,
  searchQuery = "",
  isCollapsed: propIsCollapsed,
  onToggleCollapse,
  // callbacks
  onProvinceClick,
  onProvinceHover,
  onDistrictClick,
  onDistrictHover,
  onDestinationClick,
  onCardHover,
  onCategoryFilter,
  onSearch,
  onBreadcrumbClick,
  onAddToTrip,
  tripStops = [],
}) {
  const [internalCollapsed, setInternalCollapsed] = useState(true);
  const collapsed = propIsCollapsed !== undefined ? propIsCollapsed : internalCollapsed;
  const handleToggle = onToggleCollapse || (() => setInternalCollapsed((c) => !c));
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortByRating, setSortByRating] = useState(false);
  const [topRatedOnly, setTopRatedOnly] = useState(false);

  function handleCategoryChange(cat) {
    setCategoryFilter(cat);
    onCategoryFilter?.(cat === "All" ? null : cat);
  }

  const isSearchActive = Boolean(searchQuery && searchQuery.trim().length > 0);
  const normalizedProvince = normalizeProvince(selectedProvince);
  const normalizedDistrict = normalizeDistrict(selectedDistrict);

  // ── Dynamic Back Button Logic ──
  let showBackButton = false;
  let backButtonLabel = "";

  if (isSearchActive) {
    showBackButton = true;
    backButtonLabel = "Clear";
  } else if (normalizedDistrict) {
    showBackButton = true;
    backButtonLabel = normalizedProvince ? `${normalizedProvince} Province` : "All Provinces";
  } else if (normalizedProvince) {
    showBackButton = true;
    backButtonLabel = "All Provinces";
  }

  function handleBackClick() {
    if (isSearchActive) {
      onSearch?.("");
      return;
    }
    if (normalizedDistrict) {
      // From District view → clears only District state, returns to parent Province
      onDistrictClick?.(null);
      onBreadcrumbClick?.("province");
      return;
    }
    if (normalizedProvince) {
      // From Province view → clears Province state, returns to All Provinces
      onProvinceClick?.(null);
      onBreadcrumbClick?.("home");
      return;
    }
  }

  // ── Derive what to show based on drilldown level ──
  let content = null;
  let panelTitle = "All Provinces";

  if (isSearchActive) {
    // Search Results view
    panelTitle = "Search Results";
    const q = searchQuery.trim().toLowerCase();
    const searchResults = (filteredDestinations && filteredDestinations.length > 0)
      ? filteredDestinations
      : destinations.filter((d) => {
          return [
            d.name,
            d.district,
            d.province,
            d.category,
            d.subcategory,
            ...(Array.isArray(d.tags) ? d.tags : []),
            d.tagline,
            d.description,
          ].some((f) => f && f.toLowerCase().includes(q));
        });

    content = searchResults.length > 0 ? (
      <div className="flex flex-col gap-3">
        <div className="text-xs text-white/45 px-1 font-medium">
          Found {searchResults.length} {searchResults.length === 1 ? "place" : "places"} matching "{searchQuery}"
        </div>
        {searchResults.map((dest) => (
          <DestinationCard
            key={dest.id}
            destination={dest}
            onHover={(d) => onCardHover?.(d, "destination")}
            onClick={onDestinationClick}
            onAddToTrip={onAddToTrip}
            tripStops={tripStops}
          />
        ))}
      </div>
    ) : (
      <EmptyState message={`No destinations found matching "${searchQuery}"`} />
    );
  } else if (!selectedProvince) {
    // Level 0: show all provinces
    panelTitle = "All Provinces";
    const pData = pDataProp || provinceData || {};
    const provinceNames = Object.keys(pData);

    content = (
      <div className="flex flex-col gap-3">
        {provinceNames.map((pName) => (
          <ProvinceCard
            key={pName}
            name={pName}
            data={pData[pName]}
            onHover={(n) => { onProvinceHover?.(n); onCardHover?.(n, "province"); }}
            onClick={onProvinceClick}
          />
        ))}
      </div>
    );
  } else if (!selectedDistrict) {
    // Level 1: show districts in selected province
    panelTitle = `${normalizedProvince} Province`;

    // Get unique districts in this province
    const districtMap = {};
    destinations
      .filter((d) => normalizeProvince(d.province) === normalizedProvince)
      .forEach((d) => {
        if (d.district) {
          if (!districtMap[d.district]) districtMap[d.district] = [];
          districtMap[d.district].push(d);
        }
      });

    const districtNames = Object.keys(districtMap).sort();

    content = districtNames.length > 0 ? (
      <div className="flex flex-col gap-3">
        {districtNames.map((dName) => (
          <DistrictCard
            key={dName}
            name={dName}
            destinations={districtMap[dName]}
            onHover={(n) => { onDistrictHover?.(n); onCardHover?.(n, "district"); }}
            onClick={onDistrictClick}
          />
        ))}
      </div>
    ) : (
      <EmptyState message={`No districts found in ${normalizedProvince}`} />
    );
  } else {
    // Level 2: show destinations in selected district
    panelTitle = normalizedDistrict;

    let filtered = destinations.filter((d) => {
      const inDistrict = normalizeDistrict(d.district) === normalizedDistrict;
      const inCategory = categoryFilter === "All" || d.category === categoryFilter;
      return inDistrict && inCategory;
    });

    // Apply Top Rated (4.7+) filter
    if (topRatedOnly) filtered = filtered.filter((d) => (d.rating || 0) >= 4.7);

    // Apply sort by rating
    if (sortByRating) filtered = [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0));

    // Sort/filter pill bar
    const sortBar = (
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <button
          onClick={() => setSortByRating((v) => !v)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
            sortByRating
              ? "bg-amber-400/25 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
              : "bg-sky-400/10 border border-sky-300/25 text-sky-100 hover:bg-sky-400/20 hover:text-white"
          }`}
        >
          <ArrowUpDown size={11} />
          Sort by: Highest Rated
        </button>
        <button
          onClick={() => setTopRatedOnly((v) => !v)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
            topRatedOnly
              ? "bg-amber-400/25 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
              : "bg-sky-400/10 border border-sky-300/25 text-sky-100 hover:bg-sky-400/20 hover:text-white"
          }`}
        >
          <Star size={10} fill={topRatedOnly ? "#fbbf24" : "none"} />
          Top Rated (4.7+)
        </button>
        <span className="ml-auto text-xs text-sky-200/60 font-medium">{filtered.length} places</span>
      </div>
    );

    content = (
      <>
        {sortBar}
        {filtered.length > 0 ? (
          <div className="flex flex-col gap-3">
            {filtered.map((dest) => (
              <DestinationCard
                key={dest.id}
                destination={dest}
                onHover={(d) => onCardHover?.(d, "destination")}
                onClick={onDestinationClick}
                onAddToTrip={onAddToTrip}
                tripStops={tripStops}
              />
            ))}
          </div>
        ) : (
          <EmptyState message="No destinations match this filter" />
        )}
      </>
    );
  }

  return (
    <>
      {/* Desktop: right side panel */}
      <div
        className={`hidden md:flex fixed right-3 top-20 bottom-3 z-40 flex-col transition-all duration-300 ease-out pointer-events-none ${
          collapsed ? "w-0" : "w-[350px]"
        }`}
        aria-label="Explorer panel"
      >
        {/* Toggle button */}
        <button
          onClick={handleToggle}
          className="pointer-events-auto absolute -left-6 top-6 w-6 h-10 flex items-center justify-center rounded-l-lg border border-r-0 border-sky-300/40 z-10 transition-all duration-200 bg-sky-900/50 backdrop-blur-xl text-sky-200 hover:bg-sky-800/60 hover:text-white cursor-pointer shadow-[0_4px_16px_rgba(2,8,24,0.5),0_0_12px_rgba(56,189,248,0.2)]"
          aria-label={collapsed ? "Expand panel" : "Collapse panel"}
        >
          {collapsed ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
        </button>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 28 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="pointer-events-auto flex flex-col h-full rounded-2xl overflow-hidden futuristic-blue-glass shadow-2xl"
            >
              {/* Panel header */}
              <div className="px-4 pt-4 pb-3 border-b border-sky-400/20 shrink-0">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Star size={12} className="text-amber-400 fill-amber-400 shrink-0" />
                    <h2 className="text-sm font-bold text-white tracking-wide truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{panelTitle}</h2>
                  </div>
                  {showBackButton && (
                    <button
                      type="button"
                      onClick={handleBackClick}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/30 hover:border-sky-300/50 text-sky-100 hover:text-white transition cursor-pointer shrink-0"
                      aria-label={`Go back to ${backButtonLabel}`}
                      title={`Go back to ${backButtonLabel}`}
                    >
                      <ArrowLeft size={12} className="shrink-0" />
                      <span className="truncate max-w-[130px] sm:max-w-[160px]">{backButtonLabel}</span>
                    </button>
                  )}
                </div>
                {/* Category filters - show when at district level and not searching */}
                {selectedDistrict && !isSearchActive && (
                  <CategoryFilters
                    selected={categoryFilter}
                    onChange={handleCategoryChange}
                  />
                )}
              </div>

              {/* Scrollable card list */}
              <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 scrollbar-cyan">
                {content}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile: bottom sheet */}
      <div
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 rounded-t-2xl overflow-hidden transition-all duration-300 ease-out futuristic-blue-glass ${
          collapsed ? "pointer-events-none" : "pointer-events-auto"
        }`}
        style={{
          borderBottom: "none",
        }}
      >
        {/* Drag handle + toggle */}
        <div
          className="pointer-events-auto flex flex-col items-center pt-2 pb-1 cursor-pointer"
          onClick={handleToggle}
        >
          <div className="w-8 h-1 rounded-full bg-sky-300/40" />
        </div>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              key="mobile-panel"
              initial={{ height: 0 }}
              animate={{ height: "auto" }}
              exit={{ height: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 pt-1 pb-2 border-b border-sky-400/20">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Star size={12} className="text-amber-400 fill-amber-400 shrink-0" />
                    <h2 className="text-sm font-bold text-white tracking-wide truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{panelTitle}</h2>
                  </div>
                  {showBackButton && (
                    <button
                      type="button"
                      onClick={handleBackClick}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/30 hover:border-sky-300/50 text-sky-100 hover:text-white transition cursor-pointer shrink-0"
                      aria-label={`Go back to ${backButtonLabel}`}
                      title={`Go back to ${backButtonLabel}`}
                    >
                      <ArrowLeft size={12} className="shrink-0" />
                      <span className="truncate max-w-[130px]">{backButtonLabel}</span>
                    </button>
                  )}
                </div>
                {selectedDistrict && !isSearchActive && (
                  <CategoryFilters
                    selected={categoryFilter}
                    onChange={handleCategoryChange}
                  />
                )}
              </div>

              {/* Cards */}
              <div className="overflow-y-auto px-3 py-2 space-y-2 scrollbar-cyan" style={{ maxHeight: "24rem" }}>
                {content}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────
function EmptyState({ message }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-12 text-center"
    >
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center mb-3 bg-sky-400/15 border border-sky-300/30 text-sky-300 shadow-[0_0_14px_rgba(56,189,248,0.2)]"
      >
        <MapPin size={20} />
      </div>
      <p className="text-sm text-sky-200/60 font-medium">{message}</p>
    </motion.div>
  );
}
