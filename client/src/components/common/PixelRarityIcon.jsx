export default function PixelRarityIcon({ tierId, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="shrink-0 pixel-crisp"
    >
      {tierId === 'plankton' && (
        <g>
          <rect x="3" y="3" width="2" height="2" fill="#7dd3fc" />
          <rect x="7" y="4" width="2" height="2" fill="#38bdf8" />
          <rect x="4" y="7" width="2" height="2" fill="#00f5d4" />
          <rect x="8" y="8" width="1" height="1" fill="#bae6fd" />
        </g>
      )}
      {tierId === 'schooler' && (
        <g>
          <rect x="2" y="5" width="6" height="3" fill="#10b981" />
          <rect x="3" y="4" width="4" height="1" fill="#6ee7b7" />
          <rect x="8" y="4" width="2" height="5" fill="#059669" />
          <rect x="3" y="6" width="1" height="1" fill="#020813" />
        </g>
      )}
      {tierId === 'rare' && (
        <g>
          <rect x="3" y="2" width="6" height="8" fill="#a855f7" />
          <rect x="2" y="3" width="8" height="6" fill="#c084fc" />
          <rect x="4" y="4" width="4" height="4" fill="#f3e8ff" />
          <rect x="4" y="4" width="2" height="2" fill="#ffffff" />
        </g>
      )}
      {tierId === 'deep_cut' && (
        <g>
          <rect x="1" y="3" width="10" height="7" fill="#92400e" />
          <rect x="1" y="3" width="10" height="3" fill="#fbbf24" />
          <rect x="2" y="6" width="8" height="1" fill="#020813" />
          <rect x="5" y="5" width="2" height="3" fill="#fef08a" />
        </g>
      )}
      {tierId === 'one_in_a_krillieon' && (
        <g>
          <rect x="1" y="3" width="2" height="6" fill="#ff6b4a" />
          <rect x="5" y="1" width="2" height="8" fill="#fbbf24" />
          <rect x="9" y="3" width="2" height="6" fill="#00f5d4" />
          <rect x="1" y="7" width="10" height="3" fill="#fbbf24" />
          <rect x="5" y="8" width="2" height="1" fill="#00f5d4" />
        </g>
      )}
      {tierId === 'miss' && (
        <g>
          <rect x="2" y="2" width="2" height="2" fill="#94a3b8" />
          <rect x="8" y="2" width="2" height="2" fill="#94a3b8" />
          <rect x="4" y="4" width="4" height="4" fill="#64748b" />
          <rect x="2" y="8" width="2" height="2" fill="#94a3b8" />
          <rect x="8" y="8" width="2" height="2" fill="#94a3b8" />
        </g>
      )}
    </svg>
  );
}
