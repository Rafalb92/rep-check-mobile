import { linearScale, toPolylineSegments } from "../chart-math";

describe("linearScale", () => {
  it("maps domain endpoints and midpoint onto the range", () => {
    const s = linearScale([0, 10], [0, 100]);
    expect(s(0)).toBe(0);
    expect(s(10)).toBe(100);
    expect(s(5)).toBe(50);
  });

  it("supports an inverted range (screen y grows downward)", () => {
    const s = linearScale([30, 180], [200, 0]);
    expect(s(180)).toBe(0);
    expect(s(30)).toBe(200);
    expect(s(105)).toBe(100);
  });

  it("extrapolates linearly outside the domain (no clamping)", () => {
    const s = linearScale([0, 10], [0, 100]);
    expect(s(15)).toBe(150);
    expect(s(-5)).toBe(-50);
  });

  it("returns the range midpoint for a zero-width domain instead of NaN", () => {
    const s = linearScale([5, 5], [0, 100]);
    expect(s(5)).toBe(50);
    expect(s(7)).toBe(50);
  });
});

describe("toPolylineSegments", () => {
  // Identity-ish scales keep the expected strings readable
  const x = (t: number) => t * 10;
  const y = (angle: number) => angle * 10;
  const pts = (values: (number | null)[]) =>
    values.map((angle, i) => ({ t: i, angle }));

  it("returns one segment for a continuous series", () => {
    expect(toPolylineSegments(pts([1, 2, 3]), x, y)).toEqual([
      "0,10 10,20 20,30",
    ]);
  });

  it("breaks the line at null samples", () => {
    expect(toPolylineSegments(pts([1, 2, null, 4, 5]), x, y)).toEqual([
      "0,10 10,20",
      "30,40 40,50",
    ]);
  });

  it("drops isolated single points (a polyline needs two)", () => {
    expect(toPolylineSegments(pts([1, null, 3, 4]), x, y)).toEqual([
      "20,30 30,40",
    ]);
  });

  it("ignores leading and trailing nulls", () => {
    expect(toPolylineSegments(pts([null, 1, 2, null]), x, y)).toEqual([
      "10,10 20,20",
    ]);
  });

  it("returns an empty list for an empty or all-null series", () => {
    expect(toPolylineSegments([], x, y)).toEqual([]);
    expect(toPolylineSegments(pts([null, null]), x, y)).toEqual([]);
  });

  it("rounds coordinates to one decimal to keep SVG strings small", () => {
    const series = [
      { t: 0.12345, angle: 1.06789 },
      { t: 0.2, angle: 2 },
    ];
    expect(toPolylineSegments(series, x, y)).toEqual(["1.2,10.7 2,20"]);
  });
});
