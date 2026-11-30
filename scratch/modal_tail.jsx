          {/* ── Thumbnail strip ── */}
          {images.length > 1 && (
            <div className="flex gap-3 px-6 pt-4 pb-2">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setImgIndex(i)}
                  aria-label={`Show photo ${i + 1}`}
                  className="flex-1 h-16 rounded-xl overflow-hidden transition-all duration-200"
                  style={{
                    border: i === imgIndex ? `2px solid ${accent}` : '2px solid rgba(255,255,255,0.08)',
                    opacity: i === imgIndex ? 1 : 0.55,
                  }}
                >
                  {!imgError[i] ? (
                    <img src={img} alt="" className="w-full h-full object-cover" onError={() => setImgError((p) => ({ ...p, [i]: true }))} />
                  ) : (
                    <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, #0f2744, #0d4f8c)' }} />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* ── Content ── */}
          <div className="p-6 sm:p-8">
            {/* Title block */}
            {destination.sinhalaName && (
              <p className="text-sm font-medium text-emerald-400/90 tracking-wide mb-1.5">
                {destination.sinhalaName}
              </p>
            )}
            <h2 className="text-2xl sm:text-[28px] font-bold text-slate-50 tracking-tight leading-snug mb-3">
              {destination.name}
            </h2>

            {/* Coordinates & rating row */}
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300 mb-4">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Navigation size={13} className="text-cyan-400" />
                {lat}°N, {lng}°E
              </span>
              {destination.rating && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold"
                  style={{ background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.35)', color: '#fbbf24' }}
                >
                  ★ {destination.rating} / 5.0
                </span>
              )}
            </div>

            {/* Metadata pills */}
            <div className="flex flex-wrap gap-2.5 mb-6">
              {destination.bestTimeToVisit && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full"
                  style={{ background: 'rgba(245,158,11,0.10)', border: '1px solid rgba(245,158,11,0.28)', color: '#fcd34d' }}
                >
                  <Calendar size={13} />
                  {destination.bestTimeToVisit}
                </span>
              )}
              {destination.difficulty && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full"
                  style={{ background: diff.bg, border: `1px solid ${diff.border}`, color: diff.text }}
                >
                  <Zap size={13} />
                  {destination.difficulty}
                </span>
              )}
              {destination.estimatedDuration && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full"
                  style={{ background: 'rgba(99,102,241,0.10)', border: '1px solid rgba(99,102,241,0.28)', color: '#a5b4fc' }}
                >
                  <Clock size={13} />
                  {destination.estimatedDuration}
                </span>
              )}
            </div>

            {/* Highlights */}
            {destination.highlights?.length > 0 && (
              <div className="mb-6">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-2">
                  Highlights
                </h3>
                <ul className="space-y-2">
                  {destination.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="shrink-0 mt-0.5" style={{ color: accent }} />
                      <span className="text-sm sm:text-[15px] text-slate-300 leading-[1.6]">{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* About */}
            {destination.description && (
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-2">
                  About
                </h3>
                <p className="text-sm sm:text-[15px] text-slate-300 leading-[1.7] mb-7">
                  {destination.description}
                </p>
              </div>
            )}

            {/* Action buttons — 2×2 grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/5">
              <a
                href={placeUrl(destination)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 sm:mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-slate-900 transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)', boxShadow: '0 4px 16px rgba(245,158,11,0.28)' }}
              >
                <ExternalLink size={16} />
                Open in Google Maps
              </a>

              <button
                onClick={() => onAddToTrip?.(destination)}
                disabled={isInTrip}
                className="sm:mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-200 hover:brightness-125 active:scale-[0.98] disabled:cursor-default"
                style={
                  isInTrip
                    ? { background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.4)', color: '#34d399' }
                    : { background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.4)', color: '#22d3ee' }
                }
              >
                {isInTrip ? <Check size={16} /> : <Plus size={16} />}
                {isInTrip ? 'Added to Trip' : 'Add to Trip Route'}
              </button>

              <a
                href={coordUrl(destination)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
              >
                <Navigation size={16} className="text-cyan-400" />
                Exact GPS Pin
              </a>

              <button
                onClick={handleCopyCoords}
                aria-live="polite"
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-colors hover:bg-white/10"
                style={{
                  background: copied ? 'rgba(16,185,129,0.14)' : 'rgba(255,255,255,0.05)',
                  border: copied ? '1px solid rgba(16,185,129,0.4)' : '1px solid rgba(255,255,255,0.12)',
                  color: copied ? '#34d399' : '#e2e8f0',
                }}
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
