// Which of a picked route's points get a draggable marker. A real route has hundreds of points,
// and a marker on each piles them on top of each other; this keeps them apart on screen. Pure,
// so it is tested without a map.

/** A point's place on screen, in CSS pixels from the map's top-left corner. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Markers closer than this on screen cover each other. */
export const MARKER_GAP_PX = 28;

/**
 * The indexes of the points that get a marker, in route order. Only points on the map or within
 * one map's width or height of it count, so a long route at a close zoom makes only the markers
 * near the view. Of those, the first is kept, then each point at least `gap` pixels from the last
 * kept one. The route's own last point is kept too, when it counts: it replaces the last kept
 * point if the two are closer than `gap` (unless that one is the first). Zooming in spreads the
 * points, so more of them get a marker. Points that are not finite and a map with no size give
 * none; a `gap` that is not a positive number keeps every point that counts.
 */
export function pointsToShow(
  screen: readonly ScreenPoint[],
  width: number,
  height: number,
  gap: number = MARKER_GAP_PX,
): number[] {
  if (!(width > 0 && height > 0)) return [];
  const minGap = Number.isFinite(gap) && gap > 0 ? gap : 0;
  const counts = (p: ScreenPoint): boolean =>
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.x >= -width &&
    p.x <= 2 * width &&
    p.y >= -height &&
    p.y <= 2 * height;
  const far = (a: ScreenPoint, b: ScreenPoint): boolean =>
    Math.hypot(a.x - b.x, a.y - b.y) >= minGap;

  const kept: number[] = [];
  screen.forEach((p, i) => {
    if (!counts(p)) return;
    const lastKept = kept.at(-1);
    if (lastKept === undefined || far(p, screen[lastKept]!)) kept.push(i);
  });

  const end = screen.length - 1;
  const endPoint = screen[end];
  if (endPoint !== undefined && counts(endPoint) && kept.at(-1) !== end) {
    const lastKept = kept.at(-1);
    if (lastKept !== undefined && kept.length > 1 && !far(endPoint, screen[lastKept]!)) kept.pop();
    kept.push(end);
  }
  return kept;
}
