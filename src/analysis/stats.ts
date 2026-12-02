/** Mean of the non-null values, or null if there are none. */
export function mean(values: readonly (number | null)[]): number | null {
  // TODO: move from squat-analysis.ts
  throw new Error("not implemented");
}

/** Nearest-rank percentile (p in 0..1), or null for an empty array. Does not mutate input. */
export function percentile(
  values: readonly number[],
  p: number,
): number | null {
  // TODO: move from rep-detection.ts, add the empty-array case
  throw new Error("not implemented");
}

/** Middle value (average of the two middle values for an even count), or null if empty. */
export function median(values: readonly number[]): number | null {
  // TODO
  throw new Error("not implemented");
}
