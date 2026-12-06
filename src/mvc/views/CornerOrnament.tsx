import React from 'react';

interface CornerOrnamentProps {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
}

export const CornerOrnament: React.FC<CornerOrnamentProps> = ({
  position,
  className = '',
}) => {
  const rotationMap: Record<CornerOrnamentProps['position'], string> = {
    'top-right': 'rotate(0)',
    'bottom-right': 'rotate(90)',
    'bottom-left': 'rotate(180)',
    'top-left': 'rotate(270)',
  };

  return (
    <svg
      viewBox="0 0 48 48"
      width="32"
      height="32"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ transform: rotationMap[position] }}
    >
      <path
        d="M44 4 H14 C9 4 4 9 4 14 V44"
        fill="none"
        stroke="#c89b3c"
        strokeWidth="1.5"
        strokeOpacity="0.65"
      />
      <path
        d="M38 10 H16 C12.5 10 10 12.5 10 16 V38"
        fill="none"
        stroke="#c89b3c"
        strokeWidth="1"
        strokeOpacity="0.4"
      />
      <path
        d="M44 4 C34 4 30 10 26 14 C22 18 18 22 14 26 C10 30 4 34 4 44"
        fill="none"
        stroke="#c89b3c"
        strokeWidth="1.1"
        strokeOpacity="0.45"
      />
      <circle cx="38" cy="10" r="2.2" fill="#d4a853" fillOpacity="0.8" />
      <circle cx="10" cy="38" r="2.2" fill="#d4a853" fillOpacity="0.8" />
      <path
        d="M32 6 L34 10 L30 12 L28 8 Z"
        fill="#227c7a"
        fillOpacity="0.75"
      />
    </svg>
  );
};
