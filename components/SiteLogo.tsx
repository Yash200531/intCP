import Image from 'next/image';

/* intCP site logo (Yash's artwork: chevron mark + orange dot + intCP
   wordmark). Transparent PNG variants: white for dark surfaces, ink
   (#17191c) for light surfaces, orange dot preserved in both.
   `auto` crossfades between the ink and white variants on theme
   switch: both are rendered (ink in flow, white absolutely layered
   above it) and opacity transitions over 300ms with the .dark class
   (@custom-variant dark in app/globals.css), so the switch never
   flashes, jumps, or shows a wrong-colour logo, and the box size
   never changes. Both variants load eagerly so neither is ever
   missing at toggle time. */

type LogoKind = 'wordmark' | 'lockup' | 'mark';
type LogoTone = 'white' | 'ink' | 'auto';

const ASSETS: Record<
  LogoKind,
  { white: string; ink: string; width: number; height: number }
> = {
  wordmark: {
    white: '/logo/wordmark-white.png',
    ink: '/logo/wordmark-ink.png',
    width: 1020,
    height: 195,
  },
  lockup: {
    white: '/logo/lockup-white.png',
    ink: '/logo/lockup-ink.png',
    width: 1020,
    height: 242,
  },
  mark: {
    white: '/logo/mark-white.png',
    ink: '/logo/mark-ink.png',
    width: 340,
    height: 246,
  },
};

export default function SiteLogo({
  kind = 'wordmark',
  tone = 'auto',
  height = 28,
  alt = 'intCP',
  className = '',
}: {
  kind?: LogoKind;
  tone?: LogoTone;
  height?: number;
  alt?: string;
  className?: string;
}) {
  const asset = ASSETS[kind];

  function img(src: string, imgAlt: string) {
    return (
      <Image
        src={src}
        width={asset.width}
        height={asset.height}
        alt={imgAlt}
        loading="eager"
        className="block"
        style={{ height, width: 'auto' }}
      />
    );
  }

  if (tone === 'white') {
    return (
      <span className={`inline-flex items-center ${className}`}>
        {img(asset.white, alt)}
      </span>
    );
  }

  if (tone === 'ink') {
    return (
      <span className={`inline-flex items-center ${className}`}>
        {img(asset.ink, alt)}
      </span>
    );
  }

  return (
    <span className={`relative inline-flex items-center ${className}`}>
      {img(asset.ink, alt)}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 dark:opacity-100"
      >
        {img(asset.white, '')}
      </span>
    </span>
  );
}
