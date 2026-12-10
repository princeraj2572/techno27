// One motion system for the landing page. CSS reads the same values from the --m-* variables in globals.css,
// so keep both in step when changing a value here.
export const DURATION = {
  fast: 180, // presses, hovers, small state changes
  base: 450, // reveals, card and caption moves
  slow: 900, // big entrances, image masks, crossfades
} as const;

export const EASING = {
  out: "cubic-bezier(.2,.8,.2,1)", // default: fast start, soft landing
  spring: "cubic-bezier(.3,1.4,.5,1)", // a little overshoot, for stamps and things that "land"
} as const;

export const STAGGER_MS = 70; // gap between children in a staggered reveal
export const HINDI_DELAY_MS = 150; // the Hindi word follows the Latin letters of a cut-out title

export const ms = (n: number) => `${n}ms`;
