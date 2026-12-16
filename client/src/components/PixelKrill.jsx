import { KRILL_COLORS, THEME_COLORS } from '../../../shared/gameConfig.js';

function PixelAccessory({ accessoryId }) {
  switch (accessoryId) {
    case 'crown':
      return (
        <g shapeRendering="crispEdges">
          <rect x="6" y="1" width="1" height="2" fill="#fbbf24" />
          <rect x="8" y="0" width="1" height="3" fill="#fbbf24" />
          <rect x="10" y="1" width="1" height="2" fill="#fbbf24" />
          <rect x="6" y="2" width="5" height="2" fill="#f59e0b" />
          <rect x="7" y="2" width="1" height="1" fill="#ff6b4a" />
          <rect x="9" y="2" width="1" height="1" fill="#00f5d4" />
        </g>
      );
    case 'tophat':
      return (
        <g shapeRendering="crispEdges">
          <rect x="6" y="0" width="5" height="3" fill="#1e293b" />
          <rect x="6" y="2" width="5" height="1" fill="#ff6b4a" />
          <rect x="5" y="3" width="7" height="1" fill="#0f172a" />
        </g>
      );
    case 'snorkel':
      return (
        <g shapeRendering="crispEdges">
          <rect x="2" y="1" width="1" height="6" fill="#ff6b4a" />
          <rect x="2" y="1" width="2" height="1" fill="#7dd3fc" />
          <rect x="2" y="6" width="3" height="1" fill="#ff6b4a" />
        </g>
      );
    case 'eo_pin':
      return (
        <g shapeRendering="crispEdges">
          <rect x="9" y="6" width="3" height="3" fill="#020813" />
          <rect x="9" y="6" width="1" height="3" fill="#ff6b4a" />
          <rect x="10" y="6" width="1" height="1" fill="#ff6b4a" />
          <rect x="10" y="8" width="1" height="1" fill="#ff6b4a" />
          <rect x="11" y="6" width="1" height="3" fill="#00f5d4" />
        </g>
      );
    case 'glasses':
      return (
        <g shapeRendering="crispEdges">
          <rect x="4" y="4" width="3" height="2" fill="#020813" />
          <rect x="5" y="4" width="1" height="1" fill="#00f5d4" />
          <rect x="7" y="4" width="2" height="1" fill="#00f5d4" />
        </g>
      );
    default:
      return null;
  }
}

export default function PixelKrill({
  colorId = 'eo_coral',
  accessoryId = 'none',
  size = 84,
  flip = false,
  animateSwim = true,
  showBubbles = true,
  className = '',
}) {
  const palette = KRILL_COLORS.find((c) => c.id === colorId) || KRILL_COLORS[0];
  const height = Math.round(size * 0.75);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none pixel-crisp ${
        animateSwim ? 'pixel-bob' : ''
      } ${className}`}
      style={{
        width: size,
        height,
        transform: flip ? 'scaleX(-1)' : undefined,
        filter: 'drop-shadow(3px 3px 0px #020813)',
      }}
    >
      {showBubbles && animateSwim && (
        <>
          <span className="absolute -top-2 left-1 w-1.5 h-1.5 bg-[#7dd3fc] pixel-bob" />
          <span className="absolute -top-4 left-3 w-1 h-1 bg-[#00f5d4] pixel-bob" />
        </>
      )}

      <svg viewBox="0 0 18 13" className="w-full h-full overflow-visible" shapeRendering="crispEdges">
        {/* Dark pixel outline silhouette */}
        <rect x="4" y="3" width="7" height="6" fill={THEME_COLORS.abyssTop} />
        <rect x="10" y="4" width="5" height="4" fill={THEME_COLORS.abyssTop} />

        {/* Segmented Carapace */}
        <rect x="4" y="4" width="4" height="4" fill={palette.hex} />
        <rect x="5" y="4" width="3" height="1" fill={palette.glow} />
        <rect x="8" y="4" width="3" height="4" fill={palette.hex} />
        <rect x="8" y="4" width="2" height="1" fill={palette.glow} />
        <rect x="11" y="5" width="3" height="3" fill={palette.shade} />
        <rect x="11" y="5" width="2" height="1" fill={palette.hex} />

        {/* Bioluminescent Belly Photophores */}
        <rect x="5" y="8" width="1" height="1" fill={THEME_COLORS.bioCyan} />
        <rect x="7" y="8" width="1" height="1" fill={THEME_COLORS.bioCyan} />
        <rect x="9" y="8" width="1" height="1" fill={THEME_COLORS.bioCyan} />
        <rect x="11" y="8" width="1" height="1" fill={THEME_COLORS.bioCyan} />

        {/* Expressive Pixel Eye */}
        <rect x="5" y="5" width="2" height="2" fill={THEME_COLORS.abyssTop} />
        <rect x="5" y="5" width="1" height="1" fill="#ffffff" />

        {/* Frame A: Legs & Tail Up / Whiskers Straight */}
        <g className={animateSwim ? 'pixel-frame-a' : ''}>
          <rect x="1" y="4" width="3" height="1" fill={palette.glow} />
          <rect x="2" y="6" width="2" height="1" fill={palette.hex} />
          <rect x="14" y="4" width="2" height="1" fill={palette.hex} />
          <rect x="15" y="6" width="2" height="1" fill={palette.glow} />
          <rect x="14" y="8" width="2" height="1" fill={palette.shade} />
          <rect x="5" y="9" width="1" height="2" fill={palette.glow} />
          <rect x="7" y="9" width="1" height="2" fill={palette.glow} />
          <rect x="9" y="9" width="1" height="2" fill={palette.glow} />
          <rect x="11" y="9" width="1" height="1" fill={palette.hex} />
        </g>

        {/* Frame B: Legs & Tail Flicked / Whiskers Angled */}
        {animateSwim && (
          <g className="pixel-frame-b">
            <rect x="1" y="3" width="2" height="1" fill={palette.glow} />
            <rect x="3" y="4" width="1" height="1" fill={palette.glow} />
            <rect x="1" y="7" width="3" height="1" fill={palette.hex} />
            <rect x="14" y="5" width="3" height="1" fill={palette.glow} />
            <rect x="14" y="7" width="3" height="1" fill={palette.hex} />
            <rect x="6" y="9" width="1" height="2" fill={palette.glow} />
            <rect x="8" y="9" width="1" height="2" fill={palette.glow} />
            <rect x="10" y="9" width="1" height="2" fill={palette.glow} />
            <rect x="12" y="9" width="1" height="1" fill={palette.hex} />
          </g>
        )}

        <PixelAccessory accessoryId={accessoryId} />
      </svg>
    </div>
  );
}
