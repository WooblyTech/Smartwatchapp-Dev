/**
 * Responsive scaling for smartwatches of ANY size / resolution / density.
 *
 * Everything scales from the screen's SHORTEST side relative to a reference
 * design size, so a 240px, 360px, 410px or 466px watch — round or square,
 * portrait or landscape — all get proportional layout. The `useResponsive`
 * hook re-computes when the watch's display size, font scale, or orientation
 * changes at runtime.
 */
import { useEffect, useState } from 'react';
import { Dimensions, PixelRatio, ScaledSize } from 'react-native';

// Reference design size — a typical mid-range square smartwatch.
const BASE = 360;

// Layout targets the app WINDOW — that is the surface RN actually draws into
// and what this watch displays. (Its `screen` metric reads smaller than the
// window, which is bogus; using it shrank the UI and left edge gaps.)
function visibleSize(window: ScaledSize, _screen?: ScaledSize) {
  return { width: window.width, height: window.height };
}

export interface Responsive {
  width: number;
  height: number;
  short: number;
  long: number;
  scale: number;
  isSquareish: boolean;
  /** width percentage (0-100) → px */
  wp: (percent: number) => number;
  /** height percentage (0-100) → px */
  hp: (percent: number) => number;
  /** scale spacing / dimensions / radii proportionally to the screen */
  s: (size: number) => number;
  /** scale a font size with clamping so it stays legible on any screen */
  f: (size: number) => number;
  /** recommended uniform screen edge padding (bigger on round-ish screens) */
  edge: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export function computeResponsive(window: ScaledSize, screen?: ScaledSize): Responsive {
  const { width, height } = visibleSize(window, screen);
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  const scale = short / BASE;
  const isSquareish = short / long > 0.85; // square/round watch vs tall phone

  const s = (size: number) => Math.round(PixelRatio.roundToNearestPixel(size * scale));

  const f = (size: number) => {
    // Moderate scaling with a low floor so text can shrink to fit tiny
    // portrait watches (e.g. 240px wide) yet stay legible, and not get
    // oversized on large screens.
    const scaled = size * clamp(scale, 0.62, 1.5);
    return Math.round(PixelRatio.roundToNearestPixel(scaled));
  };

  return {
    width,
    height,
    short,
    long,
    scale,
    isSquareish,
    wp: (p: number) => (width * p) / 100,
    hp: (p: number) => (height * p) / 100,
    s,
    f,
    // Watch panels are rounded rectangles, so anything flush to an edge gets
    // clipped by the bezel curve (the logout button was rendering cut off).
    // This inset keeps content clear of the curve without wasting width.
    edge: Math.round(short * (isSquareish ? 0.06 : 0.045)),
  };
}

/**
 * Reactive responsive metrics. Re-renders the component whenever the screen
 * dimensions change (display-size setting, font scale, rotation, fold, etc.).
 */
export function useResponsive(): Responsive {
  const [dims, setDims] = useState(() => ({
    window: Dimensions.get('window'),
    screen: Dimensions.get('screen'),
  }));

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window, screen }) =>
      setDims({ window, screen })
    );
    return () => sub.remove();
  }, []);

  return computeResponsive(dims.window, dims.screen);
}
