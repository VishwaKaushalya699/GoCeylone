import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X, ChevronLeft, ChevronRight, MapPin, Calendar,
  Zap, Clock, CheckCircle2, ExternalLink, Navigation,
  Plus, Check, Copy, Sparkles,
} from 'lucide-react';
import { placeUrl, coordUrl } from '../../utils/maps';
import { CATEGORY_FALLBACK_COVERS, DEFAULT_FALLBACK_COVER } from '../../data/destinationsData.js';
import { SurfingIcon } from './CategoryIcon';

// ─── Difficulty config ────────────────────────────────────────────────────────
const DIFFICULTY = {
  Easy:        { bg: 'rgba(16,185,129,0.12)', text: '#34d399', border: 'rgba(52,211,153,0.3)',  dot: '#10b981' },
  Moderate:    { bg: 'rgba(245,158,11,0.12)', text: '#fbbf24', border: 'rgba(251,191,36,0.3)',  dot: '#f59e0b' },
  Challenging: { bg: 'rgba(239,68,68,0.12)',  text: '#f87171', border: 'rgba(248,113,113,0.3)', dot: '#ef4444' },
};

// ─── Category color accent ────────────────────────────────────────────────────
const CATEGORY_ACCENT = {
  'Heritage':          '#f59e0b',
  'Mountains & Mist':  '#a78bfa',
  'Beaches & Surf':    '#22d3ee',
  'Waterfalls':        '#60a5fa',
  'Wildlife & Safari': '#4ade80',
  'Hidden Gems':       '#f472b6',
  'Culture & Parks':   '#4ade80',
  'Adventure':         '#06b6d4',
};

export default function DestinationModal({
  destination,
  onClose,
  onAddToTrip,
  isInTrip,
  tripStops = [],
}) {
  const [imgIndex, setImgIndex] = useState(0);
  const [imgError, setImgError] = useState({});
  const [copied, setCopied] = useState(false);

  const foundStopIndex = tripStops.findIndex((s) => s.id === destination?.id);
  const stopIndex = foundStopIndex !== -1 ? foundStopIndex : null;
  const inTrip = isInTrip || stopIndex !== null;

  // Reset gallery/copy state whenever a different place is opened
  useEffect(() => {
    setImgIndex(0);
    setImgError({});
    setCopied(false);
  }, [destination?.id]);

  if (!destination) return null;

  const handleCopyCoords = async () => {
    const [cLng, cLat] = destination.coordinates;
    const text = `${cLat.toFixed(5)}, ${cLng.toFixed(5)}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const images = destination.images || [];
  const coords = destination.coordinates || [0, 0];
  const lat = coords[1].toFixed(4);
  const lng = coords[0].toFixed(4);
  const accent = CATEGORY_ACCENT[destination.category] || '#f59e0b';
  const diff = DIFFICULTY[destination.difficulty] || DIFFICULTY.Moderate;
  const fallbackCover = CATEGORY_FALLBACK_COVERS[destination.category] || DEFAULT_FALLBACK_COVER;
  const isSurfing =
    destination.subcategory === 'Surfing' ||
    destination.tags?.includes('surfing') ||
    /surf/i.test(destination.name);

  const prevImg = () => setImgIndex((i) => (i - 1 + images.length) % images.length);
  const nextImg = () => setImgIndex((i) => (i + 1) % images.length);

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        key="backdrop"
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 md:p-8"
        style={{ background: 'rgba(0,0,0,0.80)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        {/* Modal panel */}
        <motion.div
          key="panel"
          className="relative w-full max-w-2xl rounded-3xl overflow-hidden futuristic-blue-glass scrollbar-cyan"
          style={{
            maxHeight: '92vh',
            overflowY: 'auto',
          }}
          initial={{ y: 60, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 60, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        >
          {/* ── Close button ── */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 bg-sky-950/60 border border-sky-300/30 text-sky-200 hover:text-white hover:bg-sky-900/80 shadow-lg cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>

          {/* ── Hero Image Gallery ── */}
          <div className="relative h-72 md:h-80 overflow-hidden bg-slate-900 select-none">
            {images.length > 0 && !imgError[imgIndex] ? (
              <motion.img
                key={imgIndex}
                src={images[imgIndex]}
                alt={destination.name}
                className="w-full h-full object-cover"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                onError={() => {
                  setImgError((p) => {
                    const next = { ...p, [imgIndex]: true };
                    const nextValid = images.findIndex((_, idx) => !next[idx]);
                    if (nextValid !== -1 && nextValid !== imgIndex) {
                      setImgIndex(nextValid);
                    }
                    return next;
                  });
                }}
              />
            ) : (
              <img
                src={fallbackCover}
                alt={destination.name}
                className="w-full h-full object-cover"
              />
            )}

            {/* Gradient overlay at bottom */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a204a]/90 via-transparent to-transparent pointer-events-none" />

            {/* Category & Surfing pills over image */}
            <div className="absolute top-4 left-4 flex items-center gap-2 z-10 flex-wrap">
              <div
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide"
                style={{ background: `${accent}22`, border: `1px solid ${accent}55`, color: accent, backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: accent }} />
                {destination.category}
              </div>
              {isSurfing && (
                <div
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                  style={{
                    background: 'rgba(6,182,212,0.25)',
                    border: '1px solid rgba(6,182,212,0.6)',
                    color: '#67e8f9',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                  }}
                >
                  <SurfingIcon size={13} />
                  Surfing
                </div>
              )}
            </div>

            {/* Counter pill */}
            {images.length > 1 && (
              <div
                className="absolute top-4 right-16 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wide text-white/90 select-none z-10"
                style={{
                  background: 'rgba(10,16,32,0.65)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                }}
              >
                <span>{imgIndex + 1}</span>
                <span className="text-white/40">/</span>
                <span>{images.length}</span>
              </div>
            )}

            {/* Arrow nav */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImg}
                  aria-label="Previous photo"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer z-10 text-white"
                  style={{
                    background: 'rgba(10,16,32,0.65)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
                  }}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={nextImg}
                  aria-label="Next photo"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer z-10 text-white"
                  style={{
                    background: 'rgba(10,16,32,0.65)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
                  }}
                >
                  <ChevronRight size={18} />
                </button>

                {/* Dot indicators */}
                <div
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 px-3 py-1.5 rounded-full"
                  style={{
                    background: 'rgba(10,16,32,0.65)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setImgIndex(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className="rounded-full transition-all duration-300 cursor-pointer"
                      style={{
                        width: i === imgIndex ? 22 : 6,
                        height: 6,
                        background: i === imgIndex ? accent : 'rgba(255,255,255,0.4)',
                        boxShadow: i === imgIndex ? `0 0 8px ${accent}` : 'none',
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* ── Thumbnail strip ── */}
          {images.length > 1 && (
            <div className="flex gap-3 px-6 pt-4 pb-2">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setImgIndex(i)}
                  aria-label={`Show photo ${i + 1}`}
                  className="flex-1 h-16 rounded-xl overflow-hidden transition-all duration-200 cursor-pointer hover:opacity-100"
                  style={{
                    border: i === imgIndex ? `2px solid ${accent}` : '2px solid rgba(255,255,255,0.10)',
                    opacity: i === imgIndex ? 1 : 0.6,
                    transform: i === imgIndex ? 'scale(1.02)' : 'scale(1)',
                    boxShadow: i === imgIndex ? `0 0 14px ${accent}40` : 'none',
                  }}
                >
                  {!imgError[i] ? (
                    <img src={img} alt="" className="w-full h-full object-cover" onError={() => setImgError((p) => ({ ...p, [i]: true }))} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-white/50" style={{ background: 'linear-gradient(135deg, #0f2744, #0d4f8c)' }}>Photo {i + 1}</div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* ── Content ── */}
          <div className="p-6 sm:p-8">
            {/* Title block */}
            {/* Location eyebrow */}
            {(destination.district || destination.province) && (
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] mb-1.5">
                {[destination.district && `${destination.district} District`, destination.province]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            )}
            <h2 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] mb-3">
              {destination.name}
            </h2>

            {/* Coordinates & rating row */}
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-sky-100 mb-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-sky-200">
                <Navigation size={13} className="text-sky-300" />
                {lat}°N, {lng}°E
              </span>
              {destination.rating && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold shadow-sm"
                  style={{ background: 'rgba(245,158,11,0.22)', border: '1px solid rgba(245,158,11,0.5)', color: '#fbbf24' }}
                >
                  ★ {destination.rating} / 5.0
                </span>
              )}
            </div>

            {/* Metadata pills */}
            <div className="flex flex-wrap gap-2.5 mb-6">
              {destination.bestTimeToVisit && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-200 shadow-sm"
                >
                  <Calendar size={13} />
                  {destination.bestTimeToVisit}
                </span>
              )}
              {destination.difficulty && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full"
                  style={{ background: diff.bg, border: `1px solid ${diff.border}`, color: diff.text }}
                >
                  <Zap size={13} />
                  {destination.difficulty}
                </span>
              )}
              {destination.estimatedDuration && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-sky-400/15 border border-sky-300/35 text-sky-200 shadow-sm"
                >
                  <Clock size={13} />
                  {destination.estimatedDuration}
                </span>
              )}
            </div>

            {/* Highlights */}
            {destination.highlights?.length > 0 && (
              <div className="futuristic-blue-subcard p-4 rounded-2xl mb-5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300 mb-2.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  Highlights
                </h3>
                <ul className="space-y-2">
                  {destination.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-sky-300" />
                      <span className="text-sm sm:text-[15px] text-white/90 leading-[1.6]">{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* About */}
            {(destination.overview || destination.description) && (
              <div className="futuristic-blue-subcard p-4 rounded-2xl mb-6">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300 mb-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  About
                </h3>
                <p className="text-sm sm:text-[15px] text-white/90 leading-[1.75] mb-3">
                  {destination.overview || destination.description}
                </p>
                {destination.whyVisit && (
                  <div className="pt-3 border-t border-sky-400/20">
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-amber-300 mb-1.5 flex items-center gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                      <Sparkles size={13} className="text-amber-400" />
                      Why You Should Visit
                    </h4>
                    <p className="text-sm sm:text-[15px] text-sky-100/90 leading-[1.75]">
                      {destination.whyVisit}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Action buttons — 2×2 grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <a
                href={placeUrl(destination)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-slate-950 transition-all duration-200 hover:brightness-110 active:scale-[0.98] shadow-[0_4px_16px_rgba(245,158,11,0.28)]"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)' }}
              >
                <ExternalLink size={16} />
                Open in Google Maps
              </a>

              <button
                type="button"
                onClick={() => onAddToTrip?.(destination)}
                disabled={inTrip}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all duration-200 hover:brightness-125 active:scale-[0.98] disabled:cursor-default ${
                  inTrip
                    ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                    : 'bg-sky-400/20 border border-sky-300/40 text-sky-200 hover:bg-sky-400/30 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                }`}
              >
                {inTrip ? <Check size={16} className="text-emerald-400" /> : <Plus size={16} />}
                {inTrip ? (stopIndex !== null ? `✓ Stop #${stopIndex + 1}` : '✓ Added to Route') : '+ Add to Trip Route'}
              </button>

              <a
                href={coordUrl(destination)}
                target="_blank"
                rel="noopener noreferrer"
                className="futuristic-blue-subcard hover:border-sky-300/50 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-sky-100 hover:text-white transition-all duration-200"
              >
                <Navigation size={16} className="text-sky-300" />
                Exact GPS Pin
              </a>

              <button
                onClick={handleCopyCoords}
                aria-live="polite"
                className={`futuristic-blue-subcard hover:border-sky-300/50 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  copied ? 'text-emerald-300 border-emerald-400/50' : 'text-sky-100 hover:text-white'
                }`}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy Coordinates'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
