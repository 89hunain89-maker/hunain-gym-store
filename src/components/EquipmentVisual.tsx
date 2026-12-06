import { useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { sanitizeImageUrl } from '../lib/format';

interface EquipmentVisualProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}

export function EquipmentVisual({
  src,
  alt,
  category,
  className = 'w-full h-full object-cover',
}: EquipmentVisualProps) {
  const [failed, setFailed] = useState(false);
  const safeUrl = sanitizeImageUrl(src);

  if (!safeUrl || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#151B23] via-[#10151D] to-[#0B0F14] text-[#9CA3AF] p-4 select-none"
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-xl border border-white/10 bg-[#1B222C] flex items-center justify-center mb-2">
          <Dumbbell className="w-5 h-5 text-[#B6FF3B]" />
        </div>
        <span className="text-xs font-medium text-[#D1D5DB] text-center line-clamp-2 max-w-[180px]">
          {alt}
        </span>
        {category && (
          <span className="text-[11px] text-[#6B7280] mt-1">{category}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
