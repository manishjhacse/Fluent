import { useId } from 'react';

// Each contour follows the same envelope with a progressively shifted phase.
export default function Voiceprint({ className = '' }) {
  const id = useId();
  return (
    <svg viewBox="0 8 600 232" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0.15">
          <stop stopColor="#60cef6" />
          <stop offset=".36" stopColor="#2664fa" />
          <stop offset=".68" stopColor="#4535dd" />
          <stop offset="1" stopColor="#76bafd" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} fill="none" strokeWidth="1" opacity=".85">
        {Array.from({ length: 56 }, (_, i) => {
          const k = i / 55;
          return <path key={i} d={`M-10 ${109 - 21*k}
            C 52 ${102 + 36*k}, 58 ${72 - 58*k}, 140 ${114 + 39*k}
            S 235 ${-104 + 250*k}, 313 ${99 + 49*k}
            S 411 ${238 - 280*k}, 467 ${94 - 25*k}
            S 543 ${136 + 30*k}, 610 ${92 + 13*k}`} />;
        })}
      </g>
    </svg>
  );
}
