/** False when the visitor asked for less motion (or the browser can't tell us). */
export function motionAllowed() {
  return (
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
