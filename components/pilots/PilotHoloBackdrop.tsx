'use client';

/* Shared Holo Mosaic backdrop for the /test1-theme pilot pages
   (/test1 hero + closing fields, /problem1, /manim1 and /collection1
   hero fields, and the /yours1 peach backdrop). One colour mapping
   for every pilot so the effect stays consistent: the reference
   `warm` spectrum for Ember/Rose, `cool` for Sky/Jade and muted
   `pearl` for Graphite — never the full rainbow — with the tile base
   matched to each mode's field surface so the seams blend in. Light
   mode uses the reference lightMode ink-on-pale rendering; dark mode
   uses charcoal bases with muted metal, no bright wash.
   The layer itself (.a1-holo-layer in app/test1/arclight.css) is
   pointer-transparent and bottom-weighted, so tiles gather in the
   lower glow area and stay calm behind headlines. */

import HoloMosaic, { type HoloSpectrum } from './HoloMosaic';
import type { AccentId } from '@/components/test1/pilotData';

export const HOLO_THEMES: Record<
  AccentId,
  {
    spectrum: HoloSpectrum;
    saturation: number;
    lightColor: string;
    lightMetal: string;
    darkColor: string;
    darkMetal: string;
  }
> = {
  ember: { spectrum: 'warm', saturation: 0.55, lightColor: '#f6efe5', lightMetal: '#eec39f', darkColor: '#1e1712', darkMetal: '#8a7462' },
  rose: { spectrum: 'warm', saturation: 0.5, lightColor: '#f8ecea', lightMetal: '#e9bcc4', darkColor: '#1f1518', darkMetal: '#8a6d74' },
  sky: { spectrum: 'cool', saturation: 0.5, lightColor: '#edf1f4', lightMetal: '#b8d2e4', darkColor: '#121a1f', darkMetal: '#6f8a9c' },
  jade: { spectrum: 'cool', saturation: 0.5, lightColor: '#ecf3ed', lightMetal: '#b9dbc6', darkColor: '#121a15', darkMetal: '#6e8f7c' },
  graphite: { spectrum: 'pearl', saturation: 0.12, lightColor: '#f1f1f2', lightMetal: '#d9d9dd', darkColor: '#171717', darkMetal: '#7d7d82' },
};

export default function PilotHoloBackdrop({
  dark,
  accent,
  variation,
  soft = false,
}: {
  dark: boolean;
  accent: AccentId;
  variation: number;
  /** Softer mask for tall backdrop surfaces (the /yours1 peach field),
      where the standard bottom-weighted mask would hide the tiles. */
  soft?: boolean;
}) {
  const theme = HOLO_THEMES[accent];
  return (
    <HoloMosaic
      color={dark ? theme.darkColor : theme.lightColor}
      metalColor={dark ? theme.darkMetal : theme.lightMetal}
      spectrum={theme.spectrum}
      lightMode={!dark}
      saturation={theme.saturation}
      intensity={dark ? 0.55 : 0.8}
      opacity={dark ? 0.55 : 0.62}
      fade={0.4}
      tileSize={1.2}
      gap={0.09}
      roundness={0.18}
      bevel={0.3}
      scatter={0.25}
      tilt={0.3}
      swirl={0.85}
      ripple={0.45}
      bands={1.1}
      softness={0.65}
      glitter={0.35}
      sheen={dark ? 0.35 : 0.45}
      grain={0.05}
      speed={0.32}
      variation={variation}
      mouseStrength={0.55}
      mouseRadius={0.22}
      intro
      mouseInteraction
      flipOnClick
      dpr={1.5}
      className={soft ? 'a1-holo-layer a1-holo-soft' : 'a1-holo-layer'}
    />
  );
}
