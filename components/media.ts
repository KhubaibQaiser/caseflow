// The two widths are Tailwind's `md` (48rem) and `lg` (64rem) in rem, like the CSS, so script and layout agree
// whatever the browser's default font size.

/** Tailwind `md`: where the pipeline board shows all three columns and cards drag (ADR-0014's 768px). */
export const MEDIA_WIDE = '(min-width: 48rem)';
/** Tailwind `lg`. */
export const MEDIA_DESKTOP = '(min-width: 64rem)';
export const MEDIA_REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
export const MEDIA_DARK = '(prefers-color-scheme: dark)';
