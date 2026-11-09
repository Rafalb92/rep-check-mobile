interface SeriesPoint {
  t: number;
  angle: number | null;
}

/**
 * Returns a function mapping values from `domain` to `range` linearly.
 * No clamping; a zero-width domain maps everything to the range midpoint.
 */
export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): (value: number) => number {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const domainWidth = d1 - d0;

  if (domainWidth === 0) {
    const mid = (r0 + r1) / 2;
    return () => mid;
  }

  const rangeWidth = r1 - r0;
  return (value) => r0 + ((value - d0) / domainWidth) * rangeWidth;
}

/** Rounds to one decimal place; enough precision for on-screen SVG coordinates. */
const round1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Converts a series into SVG polyline "points" strings ("x,y x,y ..."),
 * one per continuous run of non-null samples. Runs shorter than 2 points are dropped.
 * Coordinates are rounded to one decimal place.
 */
export function toPolylineSegments(
  series: readonly SeriesPoint[],
  x: (t: number) => number,
  y: (angle: number) => number,
): string[] {
  const segments: string[] = [];
  let run: string[] = [];

  const flush = () => {
    if (run.length >= 2) segments.push(run.join(" "));
    run = [];
  };

  for (const { t, angle } of series) {
    if (angle == null) {
      flush();
      continue;
    }
    run.push(`${round1(x(t))},${round1(y(angle))}`);
  }
  flush();

  return segments;
}
