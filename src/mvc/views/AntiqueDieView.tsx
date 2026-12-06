import React from 'react';

interface AntiqueDieProps {
  value: number | null;
  active?: boolean;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export const AntiqueDieView: React.FC<AntiqueDieProps> = ({ value, active = false }) => {
  const pips = value && PIP_POSITIONS[value] ? PIP_POSITIONS[value] : null;

  return (
    <div
      className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center transition-transform duration-200 select-none ${
        active
          ? 'bg-gradient-to-br from-[#f6ebd3] via-[#ebd8b0] to-[#cfa96e] shadow-[0_6px_16px_rgba(0,0,0,0.65),inset_0_1px_2px_rgba(255,255,255,0.75)] border border-[#b48336]'
          : 'bg-gradient-to-br from-[#dfd0af] via-[#cab387] to-[#a98d59] opacity-80 shadow-[0_4px_10px_rgba(0,0,0,0.5)] border border-[#8b6935]'
      }`}
      aria-label={value ? `تاس ${value}` : 'تاس آماده'}
    >
      <div className="absolute inset-1 rounded-lg border border-[#7c5324]/25 pointer-events-none" />

      {pips ? (
        <svg viewBox="0 0 100 100" className="w-full h-full p-1.5">
          {pips.map(([cx, cy], idx) => (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={value === 1 ? 11.5 : 8.5}
                fill={value === 1 ? '#7d1b18' : '#2a1509'}
              />
              <circle
                cx={cx - 1.2}
                cy={cy - 1.2}
                r={value === 1 ? 3 : 2}
                fill="rgba(255, 240, 210, 0.25)"
              />
            </g>
          ))}
        </svg>
      ) : (
        <svg
          viewBox="0 0 40 40"
          className="w-7 h-7 text-[#5e3819]/75"
          aria-hidden="true"
        >
          <circle
            cx="20"
            cy="20"
            r="11"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M20 7 L23 17 L33 20 L23 23 L20 33 L17 23 L7 20 L17 17 Z"
            fill="currentColor"
            fillOpacity="0.65"
          />
        </svg>
      )}
    </div>
  );
};
