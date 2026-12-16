export default function BrandLogo({ size = 'lg', showTagline = false, tagline = '' }) {
  const sizes = {
    sm: 'text-base sm:text-lg',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-4xl',
    xl: 'text-3xl sm:text-5xl',
  };

  return (
    <div className="inline-flex flex-col items-center select-none">
      <div
        className={`font-pixel font-bold tracking-tight ${sizes[size] || sizes.lg} leading-none`}
        style={{ textShadow: '4px 4px 0px #020813' }}
      >
        <span className="text-white">Krilli</span>
        <span className="text-[#ff6b4a]">EO</span>
        <span className="text-white">n</span>
      </div>
      {showTagline && tagline && (
        <p className="mt-3 text-xs sm:text-sm text-[#7dd3fc] font-sans text-center">
          {tagline}
        </p>
      )}
    </div>
  );
}
