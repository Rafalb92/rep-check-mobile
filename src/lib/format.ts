export const formatSeconds = (ms: number | null) =>
  ms == null ? "-" : `${(ms / 1000).toFixed(1)} s`;

export const formatDegrees = (deg: number | null) =>
  deg == null ? "-" : `${deg.toFixed(0)}°`;

/** Signed degrees for differences, e.g. "+12°" / "−4°" (U+2212 minus, same width as +). */
export const formatSignedDegrees = (deg: number | null) => {
  if (deg == null) return "-";
  const rounded = Math.round(deg);
  return rounded > 0
    ? `+${rounded}°`
    : rounded < 0
      ? `−${Math.abs(rounded)}°`
      : "0°";
};
