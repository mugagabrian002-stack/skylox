import { useId } from "react";

// The Star of Life with a pulse line across it: the mark used on the card and
// in the app header. Drawn as three crossing bars so it stays crisp at any size.
export default function StarOfLife({ className = "" }) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, "");
  const fillId = `star-fill-${uid}`;
  const clipId = `star-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Ubuzima ID"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E4002B" />
          <stop offset="100%" stopColor="#A00000" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="9" y="40" width="82" height="20" rx="10" />
          <rect x="9" y="40" width="82" height="20" rx="10" transform="rotate(60 50 50)" />
          <rect x="9" y="40" width="82" height="20" rx="10" transform="rotate(120 50 50)" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="100" height="100" fill={`url(#${fillId})`} />
        <path
          d="M2 50h28l6-11 8 22 7-15 5 9h42"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}