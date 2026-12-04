import { useState, useCallback, useEffect, useMemo } from "react";
import { Route, Eye, EyeOff } from "lucide-react";
import { destinations, provinces, provinceData, categories, geoNameToProvince, provinceToGeoName } from "../data/destinationsData.js";
import { fetchRoundTripRoute } from "../utils/routing";
import SriLankaMap from "./map/SriLankaMap";
import MapErrorBoundary from "./map/MapErrorBoundary";
import TopNav from "./ui/TopNav";
import ExplorerPanel from "./ui/ExplorerPanel";
import DestinationModal from "./explorer/DestinationModal";
import TripPlanner from "./explorer/TripPlanner";

export default function GoCeylon({
  selectedProvince: propSelectedProvince,
  onSelectProvince: propOnSelectProvince,
  selectedDistrict: propSelectedDistrict,
  onSelectDistrict: propOnSelectDistrict,
  cameraFocus: propCameraFocus,
  setCameraFocus: propSetCameraFocus,
  onGlobeReset: propOnGlobeReset,
  includeReturn: propIncludeReturn,
  onToggleIncludeReturn: propOnToggleIncludeReturn,
  tripStops: propTripStops,
  onAddToTrip: propOnAddToTrip,
  onRemoveStop: propOnRemoveStop,
  onReorderStops: propOnReorderStops,
  onClearTrip: propOnClearTrip,
  isPanelCollapsed: propIsPanelCollapsed,
  onTogglePanelCollapse: propOnTogglePanelCollapse,
  setIsPanelCollapsed: propSetIsPanelCollapsed,
} = {}) {
  const [internalIncludeReturn, setInternalIncludeReturn] = useState(false);
  const includeReturn = propIncludeReturn !== undefined ? propIncludeReturn : internalIncludeReturn;
  const onToggleIncludeReturn = propOnToggleIncludeReturn || (() => setInternalIncludeReturn((v) => !v));

  // ── Selection state ──────────────────────────────────────────────────────
  const [internalSelectedProvince, setInternalSelectedProvince] = useState(null);
  const selectedProvince = propSelectedProvince !== undefined ? propSelectedProvince : internalSelectedProvince;
  const setSelectedProvince = propOnSelectProvince || setInternalSelectedProvince;

  const [internalSelectedDistrict, setInternalSelectedDistrict] = useState(null);
  const selectedDistrict = propSelectedDistrict !== undefined ? propSelectedDistrict : internalSelectedDistrict;
  const setSelectedDistrict = propOnSelectDistrict || setInternalSelectedDistrict;

  const [internalCameraFocus, setInternalCameraFocus] = useState(null);
  const cameraFocus = propCameraFocus !== undefined ? propCameraFocus : internalCameraFocus;
  const setCameraFocus = propSetCameraFocus || setInternalCameraFocus;

  const [selectedDestination, setSelectedDestination] = useState(null);

  // ── Hover state ──────────────────────────────────────────────────────────
  const [hoveredProvince, setHoveredProvince] = useState(null);
  const [hoveredDistrict, setHoveredDistrict] = useState(null);

  // ── Trip planner state ───────────────────────────────────────────────────
  const [internalTripStops, setInternalTripStops] = useState([]);
  const tripStops = propTripStops !== undefined ? propTripStops : internalTripStops;
  const setTripStops = propTripStops !== undefined ? null : setInternalTripStops;
  const [userLocation, setUserLocation] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [fitRouteTrigger, setFitRouteTrigger] = useState(0);
  const [isRouteVisible, setIsRouteVisible] = useState(true);

  // ── Map / UI state ───────────────────────────────────────────────────────
  const [basemapStyle, setBasemapStyle] = useState("dark");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [internalPanelCollapsed, setInternalPanelCollapsed] = useState(true);
  const isPanelCollapsed = propIsPanelCollapsed !== undefined ? propIsPanelCollapsed : internalPanelCollapsed;
  const onTogglePanelCollapse = propOnTogglePanelCollapse || (() => setInternalPanelCollapsed((v) => !v));
  const setIsPanelCollapsed = propSetIsPanelCollapsed || setInternalPanelCollapsed;
  const [isTripOpen, setIsTripOpen] = useState(false);

  // ── Document title + hash routing ────────────────────────────────────────
  useEffect(() => {
    document.title = "GoCeylon — Interactive Sri Lanka Travel & Route Explorer";
    if (!window.location.hash || window.location.hash === '#ceylon-atlas' || window.location.hash === '#serendib-guide') {
      window.location.hash = 'goceylon';
    }
  }, []);

  // ── Derived: filtered destinations ───────────────────────────────────────
  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchesCategory =
        categoryFilter === "All" || d.category === categoryFilter;

      if (!q) return matchesCategory;

      const matchesSearch = [
        d.name,
        d.district,
        d.province,
        d.category,
        d.subcategory,
        ...(Array.isArray(d.tags) ? d.tags : []),
        d.tagline,
        d.description,
      ].some((field) => field && field.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, categoryFilter]);

  // ── Drilldown handlers ───────────────────────────────────────────────────
  // State stores short province names ("Western", "Central", etc.)
  // Map receives GeoJSON names via provinceToGeoName conversion
  const onProvinceClick = useCallback((provinceName) => {
    // Normalize: strip " Province" suffix if coming from GeoJSON map click
    const normalized = provinceName
      ? (geoNameToProvince[provinceName] ?? provinceName.replace(/ Province$/, ''))
      : null;
    setSelectedProvince(normalized);
    setSelectedDistrict(null);
    setSelectedDestination(null);
    setSearchQuery("");
    if (normalized) {
      setIsPanelCollapsed(false);
      setCameraFocus({ type: 'province', name: normalized, triggerId: Date.now() });
    } else {
      setCameraFocus({ type: 'globe', name: 'globe', triggerId: Date.now() });
    }
  }, [setSelectedProvince, setSelectedDistrict, setIsPanelCollapsed, setCameraFocus]);

  const onDistrictClick = useCallback((districtName) => {
    // Strip " District" suffix if the name comes from GeoJSON (map click)
    const normalized = districtName
      ? districtName.replace(/ District$/, '')
      : null;
    setSelectedDistrict(normalized);
    setSelectedDestination(null);
    setSearchQuery("");
    if (normalized) {
      setIsPanelCollapsed(false);
      setCameraFocus({ type: 'district', name: normalized, triggerId: Date.now() });
    }
  }, [setSelectedDistrict, setIsPanelCollapsed, setCameraFocus]);

  const onDestinationClick = useCallback((destination) => {
    if (destination) {
      if (destination.province) {
        const prov = geoNameToProvince[destination.province] ?? destination.province.replace(/ Province$/, '');
        setSelectedProvince(prov);
      }
      if (destination.district) {
        const dist = destination.district.replace(/ District$/, '');
        setSelectedDistrict(dist);
      }
    }
    setSelectedDestination(destination);
  }, [setSelectedProvince, setSelectedDistrict]);

  const onBreadcrumbClick = useCallback((level) => {
    // level: "home" | "province" | "district"
    if (level === "home") {
      setSelectedProvince(null);
      setSelectedDistrict(null);
      setSelectedDestination(null);
      setCameraFocus({ type: 'globe', name: 'globe', triggerId: Date.now() });
      propOnGlobeReset?.();
    } else if (level === "province") {
      setSelectedDistrict(null);
      setSelectedDestination(null);
      if (selectedProvince) {
        setCameraFocus({ type: 'province', name: selectedProvince, triggerId: Date.now() });
      }
    } else if (level === "district") {
      setSelectedDestination(null);
      if (selectedDistrict) {
        setCameraFocus({ type: 'district', name: selectedDistrict, triggerId: Date.now() });
      }
    }
  }, [setSelectedProvince, setSelectedDistrict, selectedProvince, selectedDistrict, setCameraFocus, propOnGlobeReset]);

  const [resetTrigger, setResetTrigger] = useState(0);

  const onReset = useCallback(() => {
    setSelectedProvince(null);
    setSelectedDistrict(null);
    setSelectedDestination(null);
    setHoveredProvince(null);
    setHoveredDistrict(null);
    setSearchQuery("");
    setCategoryFilter("All");
    setResetTrigger((v) => v + 1);
    setCameraFocus({ type: 'globe', name: 'globe', triggerId: Date.now() });
    propOnGlobeReset?.();
  }, [setSelectedProvince, setSelectedDistrict, setCameraFocus, propOnGlobeReset]);

  const onSearch = useCallback((query) => {
    setSearchQuery(query);
  }, []);

  // ── Trip planner handlers ────────────────────────────────────────────────
  const onAddToTrip = useCallback((destination) => {
    if (propOnAddToTrip) {
      propOnAddToTrip(destination);
    } else if (setTripStops) {
      setTripStops((prev) => {
        if (prev.length >= 10) return prev;
        if (prev.some((s) => s.id === destination.id)) return prev;
        return [...prev, destination];
      });
    }
    setIsTripOpen(true);
  }, [propOnAddToTrip, setTripStops]);

  const onRemoveStop = useCallback((id) => {
    if (propOnRemoveStop) {
      propOnRemoveStop(id);
    } else if (setTripStops) {
      setTripStops((prev) => prev.filter((s) => s.id !== id));
    }
  }, [propOnRemoveStop, setTripStops]);

  const onReorderStops = useCallback((newStops) => {
    if (propOnReorderStops) {
      propOnReorderStops(newStops);
    } else if (setTripStops) {
      setTripStops(newStops);
    }
  }, [propOnReorderStops, setTripStops]);

  const onClearTrip = useCallback(() => {
    if (propOnClearTrip) {
      propOnClearTrip();
    } else if (setTripStops) {
      setTripStops([]);
    }
    setRouteData(null);
  }, [propOnClearTrip, setTripStops]);

  const onFitRoute = useCallback(() => {
    setFitRouteTrigger((v) => v + 1);
  }, []);

  const onToggleRouteVisibility = useCallback(() => {
    setIsRouteVisible((v) => !v);
  }, []);

  const onRequestLocation = useCallback(() => {
    const handleIpFallback = () => {
      fetch('https://ipwho.is/')
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && typeof d?.longitude === 'number' && typeof d?.latitude === 'number') {
            setUserLocation([d.longitude, d.latitude]);
          } else {
            throw new Error('ipwho.is unsuccessful');
          }
        })
        .catch(() => {
          fetch('https://get.geojs.io/v1/ip/geo.json')
            .then((r) => r.json())
            .then((d) => {
              const lng = parseFloat(d.longitude);
              const lat = parseFloat(d.latitude);
              if (!isNaN(lng) && !isNaN(lat)) {
                setUserLocation([lng, lat]);
              }
            })
            .catch(() => {});
        });
    };

    if (navigator?.geolocation?.getCurrentPosition) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation([pos.coords.longitude, pos.coords.latitude]);
        },
        () => {
          handleIpFallback();
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 5000 }
      );
    } else {
      handleIpFallback();
    }
  }, []);

  // ── Auto-calculate round-trip road route ──────────────────────────────────
  const tripStopsIdsKey = JSON.stringify(tripStops.map((s) => s.id));

  useEffect(() => {
    if (tripStops.length === 0) {
      setRouteData(null);
      return;
    }
    let isCancelled = false;
    setIsCalculatingRoute(true);

    const effectiveCoords = userLocation || [79.8612, 6.9271];
    fetchRoundTripRoute(effectiveCoords, tripStops, includeReturn)
      .then((data) => {
        if (!isCancelled) {
          setRouteData(data);
          setIsCalculatingRoute(false);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.error("Route calculation error:", err);
          setIsCalculatingRoute(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [userLocation, tripStopsIdsKey, includeReturn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Search result picked in the top bar: drill straight down to that place.
  const onSelectDestination = useCallback((destination) => {
    if (destination) {
      if (destination.province) {
        const prov = geoNameToProvince[destination.province] ?? destination.province.replace(/ Province$/, '');
        setSelectedProvince(prov);
      }
      if (destination.district) {
        const dist = destination.district.replace(/ District$/, '');
        setSelectedDistrict(dist);
      }
    }
    setSelectedDestination(destination);
  }, [setSelectedProvince, setSelectedDistrict]);

  // ── Trip route for map (road geometry LineString coordinates) ─────────────
  const tripRoute = useMemo(() => {
    if (tripStops.length === 0) return null;
    if (routeData?.roadGeometry) return routeData.roadGeometry;
    const effectiveCoords = userLocation || [79.8612, 6.9271];
    return includeReturn
      ? [effectiveCoords, ...tripStops.map((s) => s.coordinates), effectiveCoords]
      : [effectiveCoords, ...tripStops.map((s) => s.coordinates)];
  }, [tripStops, routeData, userLocation, includeReturn]);

  // ── isInTrip helper ──────────────────────────────────────────────────────
  const isInTrip = useMemo(
    () => selectedDestination && tripStops.some((s) => s.id === selectedDestination.id),
    [tripStops, selectedDestination]
  );

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-950">
      {/* ── Full-viewport map ── */}
      <div className="absolute inset-0">
        <MapErrorBoundary>
          <SriLankaMap
            cameraFocus={cameraFocus}
            selectedProvince={selectedProvince ? (selectedProvince.endsWith(' Province') ? selectedProvince : (provinceToGeoName[selectedProvince] ?? `${selectedProvince} Province`)) : null}
            selectedDistrict={selectedDistrict ? (selectedDistrict.endsWith(' District') ? selectedDistrict : `${selectedDistrict} District`) : null}
            selectedDestination={selectedDestination}
            hoveredProvince={hoveredProvince ? (hoveredProvince.endsWith(' Province') ? hoveredProvince : (provinceToGeoName[hoveredProvince] ?? `${hoveredProvince} Province`)) : null}
            hoveredDistrict={hoveredDistrict ? (hoveredDistrict.endsWith(' District') ? hoveredDistrict : `${hoveredDistrict} District`) : null}
            onProvinceClick={onProvinceClick}
            onDistrictClick={onDistrictClick}
            onDestinationClick={onDestinationClick}
            onProvinceHover={(geoName) => setHoveredProvince(geoName ? (geoNameToProvince[geoName] ?? geoName.replace(/ Province$/, '')) : null)}
            onDistrictHover={(geoName) => setHoveredDistrict(geoName ? geoName.replace(/ District$/, '') : null)}
            tripRoute={tripRoute}
            tripStops={tripStops}
            userLocation={userLocation}
            onUserLocationChange={setUserLocation}
            fitRouteTrigger={fitRouteTrigger}
            resetTrigger={resetTrigger}
            isRouteVisible={isRouteVisible}
            onToggleRouteVisibility={onToggleRouteVisibility}
            basemapStyle={basemapStyle}
            onBasemapStyleChange={setBasemapStyle}
            filteredDestinations={filteredDestinations}
            searchActive={searchQuery.trim().length > 0 || categoryFilter !== "All"}
          />
        </MapErrorBoundary>
      </div>

      {/* ── Top navigation bar ── */}
      <TopNav
        selectedProvince={selectedProvince}
        selectedDistrict={selectedDistrict}
        searchQuery={searchQuery}
        categoryFilter={categoryFilter}
        categories={categories}
        provinces={provinces}
        destinations={destinations}
        onSearch={onSearch}
        onSelectDestination={onSelectDestination}
        onCategoryFilter={setCategoryFilter}
        onBreadcrumbClick={onBreadcrumbClick}
        onReset={onReset}
      />

      {/* ── Explorer panel (right side) ── */}
      <div className="absolute top-20 right-4 bottom-4 z-40 pointer-events-none">
        <ExplorerPanel
          selectedProvince={selectedProvince}
          selectedDistrict={selectedDistrict}
          destinations={destinations}
          filteredDestinations={filteredDestinations}
          provinceData={provinceData}
          provinces={provinces}
          categories={categories}
          searchQuery={searchQuery}
          categoryFilter={categoryFilter}
          isCollapsed={isPanelCollapsed}
          onToggleCollapse={onTogglePanelCollapse}
          onProvinceClick={onProvinceClick}
          onDistrictClick={onDistrictClick}
          onDestinationClick={onDestinationClick}
          onCategoryFilter={setCategoryFilter}
          onSearch={onSearch}
          onReset={onReset}
          onBreadcrumbClick={onBreadcrumbClick}
          onAddToTrip={onAddToTrip}
          tripStops={tripStops}
        />
      </div>

      {/* ── Destination modal ── */}
      {selectedDestination && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center p-4">
          <DestinationModal
            destination={selectedDestination}
            isInTrip={!!isInTrip}
            tripStops={tripStops}
            onClose={() => setSelectedDestination(null)}
            onAddToTrip={onAddToTrip}
          />
        </div>
      )}

      {/* ── Trip planner modal / drawer ── */}
      <TripPlanner
        isOpen={isTripOpen}
        onClose={() => setIsTripOpen(false)}
        tripStops={tripStops}
        userLocation={userLocation}
        onRequestLocation={onRequestLocation}
        onRemoveStop={onRemoveStop}
        onReorderStops={onReorderStops}
        onClearTrip={onClearTrip}
        routeData={routeData}
        isCalculatingRoute={isCalculatingRoute}
        onFitRoute={onFitRoute}
        isRouteVisible={isRouteVisible}
        onToggleRouteVisibility={onToggleRouteVisibility}
        includeReturn={includeReturn}
        onToggleIncludeReturn={onToggleIncludeReturn}
      />

      {/* ── Persistent Smoked-Glass Trip Planner Floating Dock (bottom-center) ── */}
      {!isTripOpen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 pointer-events-auto select-none">
          {/* Main Pill Button */}
          <button
            type="button"
            onClick={() => setIsTripOpen(true)}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full futuristic-blue-glass shadow-[0_12px_36px_rgba(0,0,0,0.65)] transition-all duration-200 cursor-pointer active:scale-95 ${
              tripStops.length > 0
                ? "border-amber-400/50 hover:border-amber-400/80 text-amber-300"
                : "border-sky-300/40 hover:border-sky-300/70 text-sky-100 hover:text-white"
            }`}
            aria-label="Open Round-Trip Route Planner"
            title="Open Round-Trip Route Planner"
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                tripStops.length > 0
                  ? "bg-amber-400/20 text-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.3)]"
                  : "bg-white/10 text-slate-300"
              }`}
            >
              <Route size={14} />
            </div>
            <span className="text-xs sm:text-sm font-semibold tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
              {tripStops.length > 0 ? `Trip Route (${tripStops.length})` : "Trip Planner"}
            </span>
            {tripStops.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#fbbf24]" />
            )}
          </button>

          {/* Attached Quick ON/OFF Route Eye Toggle */}
          {tripStops.length > 0 && (
            <button
              type="button"
              onClick={onToggleRouteVisibility}
              title={isRouteVisible ? "Hide route line on map" : "Show route line on map"}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-full futuristic-blue-glass shadow-[0_12px_36px_rgba(0,0,0,0.65)] text-xs font-semibold transition-all duration-200 cursor-pointer active:scale-95 ${
                isRouteVisible
                  ? "border-sky-400/60 hover:border-sky-400/80 text-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.25)]"
                  : "border-sky-300/30 hover:border-sky-300/50 text-sky-200/60 hover:text-sky-100"
              }`}
              aria-label={isRouteVisible ? "Route visible, click to hide" : "Route hidden, click to show"}
            >
              {isRouteVisible ? (
                <Eye size={14} className="text-sky-400" />
              ) : (
                <EyeOff size={14} className="text-slate-400" />
              )}
              <span className="hidden sm:inline">Route:</span>
              <span>{isRouteVisible ? "ON" : "OFF"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const CeylonAtlas = GoCeylon;
