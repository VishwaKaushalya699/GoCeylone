import { AnimatePresence, motion } from 'framer-motion';
import {
  MapPin,
  X,
  Trash2,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Route,
  Navigation,
  RotateCw,
  Maximize2,
  Compass,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';

export default function TripPlanner({
  isOpen,
  onClose,
  tripStops = [],
  userLocation,
  onRequestLocation,
  onRemoveStop,
  onReorderStops,
  onClearTrip,
  routeData,
  isCalculatingRoute,
  onFitRoute,
  isRouteVisible = true,
  onToggleRouteVisibility,
  includeReturn = false,
  onToggleIncludeReturn,
}) {
  if (!isOpen) return null;

  const effectiveUserCoords = userLocation || [79.8612, 6.9271];
  const isDefaultLocation = !userLocation;

  const handleMoveUp = (index) => {
    if (index <= 0) return;
    const next = [...tripStops];
    const temp = next[index - 1];
    next[index - 1] = next[index];
    next[index] = temp;
    onReorderStops?.(next);
  };

  const handleMoveDown = (index) => {
    if (index >= tripStops.length - 1) return;
    const next = [...tripStops];
    const temp = next[index + 1];
    next[index + 1] = next[index];
    next[index] = temp;
    onReorderStops?.(next);
  };

  const handleOpenGoogleMaps = () => {
    if (routeData?.googleMapsUrl) {
      window.open(routeData.googleMapsUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 pointer-events-none flex items-end sm:items-center justify-center p-3 sm:p-6">
        {/* Backdrop for click outside */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto"
        />

        {/* Floating Smoked-Glass Trip Planner Panel */}
        <motion.div
          initial={{ y: 40, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
          className="relative w-full max-w-lg rounded-3xl overflow-hidden futuristic-blue-glass shadow-2xl pointer-events-auto flex flex-col max-h-[88vh]"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-sky-400/20 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]">
                <Route size={16} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  Trip Route Planner
                </h2>
                <p className="text-[11px] text-sky-200/70">
                  {includeReturn ? 'Closed-loop round trip' : 'One-way multi-stop route'} via GPS • {tripStops.length} selected {tripStops.length === 1 ? 'stop' : 'stops'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Route Visibility ON/OFF Toggle */}
              {tripStops.length > 0 && (
                <button
                  type="button"
                  onClick={onToggleRouteVisibility}
                  title={isRouteVisible ? "Hide route line on map" : "Show route line on map"}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    isRouteVisible
                      ? "bg-sky-400/20 border-sky-300/40 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.25)]"
                      : "bg-sky-950/40 border-sky-300/20 text-sky-200/60 hover:text-white"
                  }`}
                  aria-label={isRouteVisible ? "Route visible, click to hide" : "Route hidden, click to show"}
                >
                  {isRouteVisible ? (
                    <Eye size={13} className="text-sky-300" />
                  ) : (
                    <EyeOff size={13} className="text-sky-400/60" />
                  )}
                  <span>Route: {isRouteVisible ? "ON" : "OFF"}</span>
                </button>
              )}

              {routeData?.roadGeometry && (
                <button
                  type="button"
                  onClick={onFitRoute}
                  title="Fit route on map"
                  className="p-2 rounded-full hover:bg-sky-400/20 text-sky-200 hover:text-white transition cursor-pointer"
                  aria-label="Fit route on map"
                >
                  <Maximize2 size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-sky-400/20 text-sky-200/70 hover:text-white transition cursor-pointer"
                aria-label="Close trip planner"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Summary Stats Bar */}
          <div className="grid grid-cols-3 gap-2 px-5 py-3.5 bg-sky-950/35 border-b border-sky-400/20 shrink-0">
            <div className="futuristic-blue-subcard px-3 py-2.5 rounded-2xl text-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-sky-300/80 block mb-0.5">
                Distance
              </span>
              <span className="text-sm sm:text-base font-black text-amber-300 drop-shadow-sm">
                {isCalculatingRoute ? (
                  <span className="animate-pulse">...</span>
                ) : routeData?.distanceKm ? (
                  `${routeData.distanceKm.toFixed(1)} km`
                ) : (
                  '-- km'
                )}
              </span>
            </div>

            <div className="futuristic-blue-subcard px-3 py-2.5 rounded-2xl text-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-sky-300/80 block mb-0.5">
                Est. Drive
              </span>
              <span className="text-sm sm:text-base font-black text-sky-300 drop-shadow-sm">
                {isCalculatingRoute ? (
                  <span className="animate-pulse">...</span>
                ) : routeData?.driveTimeFormatted ? (
                  routeData.driveTimeFormatted
                ) : (
                  '--'
                )}
              </span>
            </div>

            <div className="futuristic-blue-subcard px-3 py-2.5 rounded-2xl text-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-sky-300/80 block mb-0.5">
                Trip Duration
              </span>
              <span className="text-sm sm:text-base font-black text-emerald-300 drop-shadow-sm">
                {isCalculatingRoute ? (
                  <span className="animate-pulse">...</span>
                ) : routeData?.recommendedDays ? (
                  routeData.recommendedDays === 1 ? '1 Day' : `${routeData.recommendedDays} Days`
                ) : (
                  '--'
                )}
              </span>
            </div>
          </div>

          {/* Ordered Route Timeline (Scrollable) */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 scrollbar-cyan">
            {/* Top Node: Start (User Location) */}
            <div className="futuristic-blue-subcard flex items-start gap-3 p-3 rounded-2xl border-sky-400/35">
              <div className="w-8 h-8 rounded-full bg-sky-400/20 border border-sky-300 flex items-center justify-center text-sky-200 shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.4)]">
                <Navigation size={14} className="rotate-45" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-300 drop-shadow-sm">
                    Start Node
                  </span>
                  {onRequestLocation && (
                    <button
                      type="button"
                      onClick={onRequestLocation}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-400/20 hover:bg-sky-400/30 text-sky-100 border border-sky-300/35 transition cursor-pointer"
                      title="Detect device GPS"
                    >
                      <RotateCw size={10} />
                      <span>{isDefaultLocation ? 'Use My GPS' : 'Refresh GPS'}</span>
                    </button>
                  )}
                </div>
                <p className="text-xs font-bold text-white mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  {isDefaultLocation ? 'Colombo (Default Starting Point)' : 'My Current Device Location'}
                </p>
                <p className="text-[10px] text-sky-200/60 font-mono mt-0.5">
                  {effectiveUserCoords[1].toFixed(4)}°N, {effectiveUserCoords[0].toFixed(4)}°E
                </p>
              </div>
            </div>

            {/* Connecting line */}
            <div className="ml-7 w-0.5 h-3 bg-gradient-to-b from-sky-400 to-amber-400 -my-1 opacity-60" />

            {/* Intermediate Numbered Stops */}
            {tripStops.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-2xl futuristic-blue-subcard border-dashed border-sky-300/30">
                <Compass size={24} className="text-sky-300/60 mx-auto mb-2" />
                <p className="text-xs font-medium text-sky-100">No destinations in route yet</p>
                <p className="text-[11px] text-sky-200/60 mt-1">
                  Click "+ Add to Trip Route" on any place or map pin to add stops to this round trip.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {tripStops.map((stop, i) => (
                  <div
                    key={stop.id}
                    className="futuristic-blue-subcard hover:border-sky-300/45 flex items-center gap-3 p-3 rounded-2xl transition-all group"
                  >
                    {/* Numbered badge */}
                    <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-slate-950 bg-gradient-to-br from-amber-400 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.5)] shrink-0">
                      {i + 1}
                    </span>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{stop.name}</p>
                      <p className="text-[10px] text-sky-200/70 truncate">
                        {stop.district} District • {stop.province}
                      </p>
                    </div>

                    {/* Reorder and remove buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveUp(i)}
                        disabled={i === 0}
                        title="Move Stop Up"
                        aria-label={`Move ${stop.name} up`}
                        className="p-1 rounded-lg text-sky-200/70 hover:text-white hover:bg-sky-400/20 disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer"
                      >
                        <ChevronUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveDown(i)}
                        disabled={i === tripStops.length - 1}
                        title="Move Stop Down"
                        aria-label={`Move ${stop.name} down`}
                        className="p-1 rounded-lg text-sky-200/70 hover:text-white hover:bg-sky-400/20 disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer"
                      >
                        <ChevronDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveStop?.(stop.id)}
                        title="Remove Stop"
                        aria-label={`Remove ${stop.name} from trip`}
                        className="p-1 rounded-lg text-sky-200/70 hover:text-red-300 hover:bg-red-500/20 transition cursor-pointer ml-1"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Return to Starting Location Toggle */}
            <div className="futuristic-blue-subcard flex items-center justify-between p-3 rounded-2xl mt-3 mb-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                    includeReturn
                      ? 'bg-sky-400/25 text-sky-300 border border-sky-400/50 shadow-[0_0_10px_rgba(56,189,248,0.3)]'
                      : 'bg-sky-950/40 text-sky-200/60 border border-sky-300/20'
                  }`}
                >
                  <RotateCcw
                    size={14}
                    className={includeReturn ? 'rotate-180 transition-transform duration-300' : ''}
                  />
                </div>
                <div>
                  <span className="text-xs font-bold text-white block drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                    Return to Starting Location
                  </span>
                  <span className="text-[10px] text-sky-200/70 block">
                    {includeReturn
                      ? 'Closed-loop round trip finishes back at origin'
                      : 'One-way multi-stop sequential route'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleIncludeReturn}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all duration-200 cursor-pointer active:scale-95 shrink-0 ${
                  includeReturn
                    ? 'bg-sky-400/25 border-sky-300/50 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                    : 'bg-sky-950/40 border-sky-300/20 text-sky-200/60 hover:text-white'
                }`}
                title={includeReturn ? 'Disable return to start' : 'Enable return to start'}
                aria-label="Toggle return to starting location"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    includeReturn ? 'bg-sky-400 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>{includeReturn ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Bottom Node: Return (Visible ONLY when includeReturn is true) */}
            {includeReturn && (
              <>
                <div className="ml-7 w-0.5 h-3 bg-gradient-to-b from-amber-400 to-sky-400 -my-1 opacity-60" />
                <div className="futuristic-blue-subcard flex items-start gap-3 p-3 rounded-2xl border-sky-400/35">
                  <div className="w-8 h-8 rounded-full bg-sky-400/20 border border-sky-300 flex items-center justify-center text-sky-200 shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.4)]">
                    <Check size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-300 drop-shadow-sm">
                      Return Node
                    </span>
                    <p className="text-xs font-bold text-white mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                      {isDefaultLocation ? 'Return to Colombo' : 'Return to My Current Location'}
                    </p>
                    <p className="text-[10px] text-sky-200/70 font-mono mt-0.5">
                      Closed loop round-trip finishes back at origin
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer CTAs */}
          <div className="flex flex-col gap-2 p-4 border-t border-sky-400/20 bg-sky-950/45 shrink-0">
            {/* Primary Google Maps Export CTA */}
            <button
              type="button"
              onClick={handleOpenGoogleMaps}
              disabled={tripStops.length === 0}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-slate-950 transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_4px_20px_rgba(245,158,11,0.3)] cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
              }}
            >
              <ExternalLink size={16} />
              <span>Open Full Route in Google Maps ↗</span>
            </button>

            {/* Secondary Controls: Focus Map & Clear Route */}
            <div className="flex items-center gap-2">
              {routeData?.roadGeometry && (
                <button
                  type="button"
                  onClick={onFitRoute}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-sky-100 futuristic-blue-subcard hover:border-sky-300/50 hover:text-white transition cursor-pointer"
                >
                  <Maximize2 size={13} className="text-sky-300" />
                  <span>Fit Map to Route</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClearTrip}
                disabled={tripStops.length === 0}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold text-red-300 bg-red-500/15 border border-red-500/30 hover:bg-red-500/25 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Trash2 size={13} />
                <span>Clear Route</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
