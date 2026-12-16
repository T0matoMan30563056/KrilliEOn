const PIXEL_BUBBLES = [
  { left: '6%', size: 4, duration: 11, delay: 0 },
  { left: '16%', size: 6, duration: 15, delay: 2 },
  { left: '29%', size: 4, duration: 10, delay: 4 },
  { left: '44%', size: 6, duration: 14, delay: 1 },
  { left: '61%', size: 8, duration: 17, delay: 3 },
  { left: '78%', size: 4, duration: 12, delay: 5 },
  { left: '92%', size: 6, duration: 16, delay: 2 },
];

export function PixelSeaweed({ className = '', height = 64 }) {
  return (
    <svg
      width={24}
      height={height}
      viewBox="0 0 8 16"
      shapeRendering="crispEdges"
      className={`pointer-events-none pixel-crisp ${className}`}
    >
      <g className="pixel-frame-a">
        <rect x="3" y="13" width="2" height="3" fill="#047857" />
        <rect x="4" y="9" width="2" height="4" fill="#10b981" />
        <rect x="3" y="5" width="2" height="4" fill="#10b981" />
        <rect x="4" y="1" width="2" height="4" fill="#34d399" />
      </g>
      <g className="pixel-frame-b">
        <rect x="3" y="13" width="2" height="3" fill="#047857" />
        <rect x="2" y="9" width="2" height="4" fill="#10b981" />
        <rect x="3" y="5" width="2" height="4" fill="#10b981" />
        <rect x="2" y="1" width="2" height="4" fill="#34d399" />
      </g>
    </svg>
  );
}

export function PixelJellyfish({ className = '' }) {
  return (
    <svg
      width={36}
      height={40}
      viewBox="0 0 10 11"
      shapeRendering="crispEdges"
      className={`pointer-events-none pixel-bob pixel-crisp opacity-45 ${className}`}
    >
      <rect x="2" y="1" width="6" height="3" fill="#a855f7" />
      <rect x="1" y="2" width="8" height="3" fill="#c084fc" />
      <rect x="3" y="2" width="2" height="1" fill="#e9d5ff" />
      <rect x="2" y="5" width="1" height="4" fill="#00f5d4" />
      <rect x="4" y="5" width="1" height="5" fill="#c084fc" />
      <rect x="6" y="5" width="1" height="4" fill="#00f5d4" />
      <rect x="8" y="5" width="1" height="3" fill="#a855f7" />
    </svg>
  );
}

export function PixelAnglerSilhouette({ className = '' }) {
  return (
    <svg
      width={48}
      height={36}
      viewBox="0 0 14 10"
      shapeRendering="crispEdges"
      className={`pointer-events-none pixel-crisp opacity-50 ${className}`}
    >
      <rect x="4" y="3" width="7" height="5" fill="#0f172a" />
      <rect x="11" y="4" width="2" height="3" fill="#1e293b" />
      <rect x="2" y="2" width="2" height="1" fill="#0f172a" />
      <rect x="1" y="3" width="2" height="2" fill="#00f5d4" />
      <rect x="5" y="4" width="1" height="1" fill="#fbbf24" />
      <rect x="4" y="6" width="1" height="1" fill="#e2e8f0" />
      <rect x="6" y="6" width="1" height="1" fill="#e2e8f0" />
    </svg>
  );
}

export default function PixelOceanDecor() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {PIXEL_BUBBLES.map((b, i) => (
        <span
          key={i}
          className="pixel-bubble absolute -bottom-4 bg-[#7dd3fc] border border-[#00f5d4]"
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
