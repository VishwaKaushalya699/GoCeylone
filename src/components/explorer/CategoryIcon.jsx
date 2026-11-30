import { Landmark, Mountain, Waves, Droplets, PawPrint, Gem, Trees } from 'lucide-react';

export function SurfingIcon({ size = 20, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Dynamic ocean wave curling */}
      <path d="M2 19c2.5-2 5-3 7.5-3 3 0 4.5 1.5 7 1.5 2 0 3.5-1 5.5-2.5" />
      <path d="M2 15c2-2 4.5-3 7-3 2.5 0 4 1.5 6.5 1.5 2.5 0 4.5-1.5 6.5-3.5" />
      <path d="M15 7.5c-1.2-1.8-3.5-2.5-5.5-1.8-2 0.7-3.2 2.5-3 4.5" />
      {/* Surfboard riding wave */}
      <path
        d="M8.5 15.5l7-9c1-1.3 2.6-1.6 3.5-.7.9.9.6 2.5-.7 3.5l-7 9c-.8 1-2 1.2-2.7.5s-.7-1.8-.1-2.6z"
        fill="currentColor"
        fillOpacity="0.3"
      />
      {/* Surfboard center stringer */}
      <line x1="8.5" y1="16" x2="18.5" y2="6" strokeWidth="1.2" opacity="0.8" />
    </svg>
  );
}

const iconMap = {
  'Heritage': Landmark,
  'Mountains & Mist': Mountain,
  'Beaches & Surf': Waves,
  'Waterfalls': Droplets,
  'Wildlife & Safari': PawPrint,
  'Hidden Gems': Gem,
  'Culture & Parks': Trees,
  'Adventure': SurfingIcon,
};

export default function CategoryIcon({ category, size = 20, className = '' }) {
  const Icon = iconMap[category] || Gem;
  return <Icon size={size} className={className} />;
}
