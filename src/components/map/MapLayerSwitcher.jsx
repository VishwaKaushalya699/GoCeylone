import { useState, useRef, useEffect } from 'react';

const STYLES = [
  {
    id: 'dark',
    label: 'Dark',
    icon: '🌑',
    description: 'Dark Matter',
  },
  {
    id: 'voyager',
    label: 'Street',
    icon: '🗺️',
    description: 'Voyager',
  },
  {
    id: 'satellite',
    label: 'Satellite',
    icon: '🛰️',
    description: 'Aerial',
  },
];

export default function MapLayerSwitcher({ currentStyle = 'dark', onStyleChange }) {
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setExpanded(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative flex flex-col items-end select-none pointer-events-auto">
      {/* Expanded option buttons fly out to the left so they never overlap the GPS button above */}
      {expanded && (
        <div className="absolute right-full mr-2.5 bottom-0 flex items-center gap-1.5 z-20">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onStyleChange?.(s.id);
                setExpanded(false);
              }}
              title={s.description}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold backdrop-blur-2xl border transition-all duration-200 cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.5)] whitespace-nowrap active:scale-95 ${
                currentStyle === s.id
                  ? 'futuristic-blue-glass border-sky-400 text-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.4)]'
                  : 'futuristic-blue-subcard border-sky-300/30 text-sky-200/80 hover:border-sky-300/60 hover:text-white'
              }`}
            >
              <span className="text-sm">{s.icon}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main toggle pill button showing active style */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        title="Switch map basemap style"
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold futuristic-blue-glass border-sky-300/50 hover:border-sky-300 text-sky-100 hover:text-white shadow-[0_6px_24px_rgba(0,0,0,0.5)] transition-all duration-200 cursor-pointer active:scale-95"
      >
        <span className="text-sm">
          {STYLES.find((s) => s.id === currentStyle)?.icon ?? '🌑'}
        </span>
        <span>
          {STYLES.find((s) => s.id === currentStyle)?.label ?? 'Dark'}
        </span>
        <span className="text-[10px] opacity-60 ml-0.5">
          {expanded ? '▲' : '▼'}
        </span>
      </button>
    </div>
  );
}
