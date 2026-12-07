import { useState } from 'react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  accent?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  accent = '#9B1C1C',
  loading = 'lazy',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#EFE8DC] text-[#5C4B3E] select-none p-4 text-center ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 30% 25%, ${accent}1f, transparent 65%)`,
        }}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-2 opacity-70"
        >
          <path
            d="M6 17C6 24.1797 11.3726 30 18 30C24.6274 30 30 24.1797 30 17H6Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M10 17C11.5 11.5 14.5 9 18 9C21.5 9 24.5 11.5 26 17"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
        </svg>
        <span className="font-display text-sm font-medium text-[#1F1712] line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
