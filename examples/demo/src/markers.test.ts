import { describe, expect, it } from 'vitest';

import { MARKER_GAP_PX, pointsToShow, type ScreenPoint } from './markers.ts';

/** `n` points on a horizontal line, `step` pixels apart, starting at (x0, 100). */
const line = (n: number, step: number, x0 = 0): ScreenPoint[] =>
  Array.from({ length: n }, (_, i) => ({ x: x0 + i * step, y: 100 }));

const W = 800;
const H = 600;

describe('pointsToShow', () => {
  it('shows nothing for no points or a map with no size', () => {
    expect(pointsToShow([], W, H)).toEqual([]);
    expect(pointsToShow(line(5, 50), 0, H)).toEqual([]);
    expect(pointsToShow(line(5, 50), W, 0)).toEqual([]);
    expect(pointsToShow(line(5, 50), Number.NaN, H)).toEqual([]);
    expect(pointsToShow(line(5, 50), -W, H)).toEqual([]);
  });

  it('shows a lone point', () => {
    expect(pointsToShow([{ x: 10, y: 10 }], W, H)).toEqual([0]);
  });

  it('keeps every point that is far enough from the last one kept', () => {
    expect(pointsToShow(line(6, 60), W, H)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('spaces crowded points out, keeping the first and the last', () => {
    // 10 px apart with a 28 px gap: every third point, and the route's end.
    const shown = pointsToShow(line(31, 10), W, H);
    expect(shown).toEqual([0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30]);
  });

  it('lets the last point replace a kept point too close to it', () => {
    // Kept: 0, 3 (30 px); the end (40 px) is 10 px from 3, so it takes 3's place.
    expect(pointsToShow(line(5, 10), W, H)).toEqual([0, 4]);
  });

  it('never drops the first point for the last', () => {
    // Every point within the gap: the start and the end are both shown.
    expect(pointsToShow(line(4, 5), W, H)).toEqual([0, 3]);
  });

  it('keeps no point more than once', () => {
    const shown = pointsToShow(line(200, 3), W, H);
    expect(new Set(shown).size).toBe(shown.length);
    expect(shown).toEqual(shown.toSorted((a, b) => a - b));
  });

  it('keeps consecutive markers at least the gap apart, but for the end', () => {
    const wiggly: ScreenPoint[] = Array.from({ length: 500 }, (_, i) => ({
      x: 50 + i * 1.3,
      y: 300 + 40 * Math.sin(i / 7),
    }));
    const shown = pointsToShow(wiggly, W, H);
    for (let k = 1; k < shown.length - 1; k++) {
      const a = wiggly[shown[k - 1]!]!;
      const b = wiggly[shown[k]!]!;
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(MARKER_GAP_PX);
    }
    expect(shown.length).toBeLessThan(wiggly.length / 10);
  });

  it('leaves out points far off the map, but keeps those within one map size of it', () => {
    const points: ScreenPoint[] = [
      { x: -2 * W, y: 100 }, // far left: out
      { x: -W / 2, y: 100 }, // half a map to the left: in
      { x: 400, y: 300 }, // on the map
      { x: 400, y: 3 * H }, // far below: out
    ];
    expect(pointsToShow(points, W, H)).toEqual([1, 2]);
  });

  it('skips points that are not finite', () => {
    const points: ScreenPoint[] = [
      { x: 10, y: 10 },
      { x: Number.NaN, y: 50 },
      { x: 100, y: Number.POSITIVE_INFINITY },
      { x: 200, y: 200 },
    ];
    expect(pointsToShow(points, W, H)).toEqual([0, 3]);
  });

  it('keeps every point that counts when the gap is not a positive number', () => {
    expect(pointsToShow(line(5, 1), W, H, 0)).toEqual([0, 1, 2, 3, 4]);
    expect(pointsToShow(line(5, 1), W, H, -10)).toEqual([0, 1, 2, 3, 4]);
    expect(pointsToShow(line(5, 1), W, H, Number.NaN)).toEqual([0, 1, 2, 3, 4]);
  });
});
