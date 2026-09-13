"use client";

import { useState, MouseEvent as ReactMouseEvent } from "react";

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readonly?: boolean;
}

export default function StarRating({ value, onChange, readonly = false }: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue !== null ? hoverValue : value;

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>, index: number) => {
    if (readonly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isLeftHalf = e.clientX - rect.left < rect.width / 2;
    setHoverValue(index + (isLeftHalf ? 0.5 : 1));
  };

  return (
    <div className="flex gap-1" onMouseLeave={() => setHoverValue(null)}>
      {[...Array(5)].map((_, i) => {
        const fillPercentage = Math.min(Math.max(displayValue - i, 0), 1) * 100;
        return (
          <div 
            key={i} 
            className={`relative w-5 h-5 md:w-6 md:h-6 ${readonly ? '' : 'cursor-pointer'}`}
            onMouseMove={(e) => handleMouseMove(e, i)}
            onClick={() => {
              if (!readonly && hoverValue !== null && onChange) {
                onChange(hoverValue);
              }
            }}
          >
            {/* Empty Star Background */}
            <svg className="text-gray-600 absolute inset-0 w-full h-full drop-shadow-sm" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            
            {/* Filled Star Foreground (Clipped based on percentage) */}
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${fillPercentage}%` }}>
              <svg className="text-[var(--accent-yellow)] w-5 h-5 md:w-6 md:h-6 drop-shadow-[0_0_6px_var(--accent-yellow)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}
