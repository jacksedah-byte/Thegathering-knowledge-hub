/**
 * One motion vocabulary for the whole hub.
 *
 * These curves come from Emil Kowalski's design-engineering rules: strong
 * ease-out for anything the user triggers, ease-in-out only for movement
 * across the screen, and a drawer curve for panels. Every component reads
 * from here, so timings never drift apart.
 */
import type { Transition } from "motion/react";

export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.77, 0, 0.175, 1];
export const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];

/** Durations in seconds, for Motion. Keep UI changes under 0.3. */
export const DURATION = {
  press: 0.12,
  quick: 0.18,
  ui: 0.24,
  panel: 0.32,
} as const;

/** A short, quiet entrance used by page sections. */
export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: DURATION.ui, ease: EASE_OUT } satisfies Transition,
};

/** Page content: a fade with almost no travel, so navigation stays fast. */
export const pageEnter = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: DURATION.quick, ease: EASE_OUT } satisfies Transition,
};
