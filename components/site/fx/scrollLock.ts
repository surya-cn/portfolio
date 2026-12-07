/**
 * Shared, counted page scroll lock. Several effects (site intro, home hero, contact shatter) can
 * hold the page still at once; the page only scrolls again once every holder has released.
 * Each holder restores nothing itself, so overlapping locks can never leave the page frozen.
 */
let holders = 0;

function apply(locked: boolean) {
  const html = document.documentElement;
  const body = document.body;
  html.style.overflow = locked ? "hidden" : "";
  body.style.overflow = locked ? "hidden" : "";
  body.style.touchAction = locked ? "none" : "";
}

/** Locks page scroll; returns a release function that is safe to call more than once. */
export function lockScroll(): () => void {
  holders += 1;
  if (holders === 1) apply(true);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders = Math.max(0, holders - 1);
    if (holders === 0) apply(false);
  };
}
