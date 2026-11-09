import { lineAngleToReference, PORTRAIT_VERTICAL } from "../geometry";

describe("lineAngleToReference (unsigned, degrees 0..90)", () => {
  const origin = { x: 0, y: 0 };
  const ref = { x: 1, y: 0 };

  it("returns 0 for a line parallel to the reference", () => {
    expect(lineAngleToReference(origin, { x: 5, y: 0 }, ref)).toBeCloseTo(0);
  });

  it("returns 90 for a line perpendicular to the reference", () => {
    expect(lineAngleToReference(origin, { x: 0, y: 3 }, ref)).toBeCloseTo(90);
  });

  it("returns 45 for a diagonal line", () => {
    expect(lineAngleToReference(origin, { x: 2, y: 2 }, ref)).toBeCloseTo(45);
  });

  it("treats the line as undirected (a->b equals b->a)", () => {
    const a = { x: 1, y: 1 };
    const b = { x: 4, y: 2 };
    expect(lineAngleToReference(a, b, ref)).toBeCloseTo(
      lineAngleToReference(b, a, ref),
    );
    // Pointing opposite to ref still folds into 0..90, not 180.
    expect(lineAngleToReference({ x: 5, y: 0 }, origin, ref)).toBeCloseTo(0);
  });

  it("ignores the sign and length of the reference", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 3, y: 1 };
    const expected = lineAngleToReference(a, b, ref);
    expect(lineAngleToReference(a, b, { x: -1, y: 0 })).toBeCloseTo(expected);
    expect(lineAngleToReference(a, b, { x: 10, y: 0 })).toBeCloseTo(expected);
  });

  it("returns 30 for a line 30 deg off the reference", () => {
    const rad = (30 * Math.PI) / 180;
    expect(
      lineAngleToReference(origin, { x: Math.cos(rad), y: Math.sin(rad) }, ref),
    ).toBeCloseTo(30);
  });

  it("returns NaN for a zero-length segment", () => {
    expect(lineAngleToReference({ x: 2, y: 3 }, { x: 2, y: 3 }, ref)).toBeNaN();
  });

  it("returns NaN for a zero-length reference", () => {
    expect(
      lineAngleToReference(origin, { x: 1, y: 1 }, { x: 0, y: 0 }),
    ).toBeNaN();
  });

  it("treats PORTRAIT_VERTICAL as the model x axis", () => {
    expect(
      lineAngleToReference(origin, { x: 7, y: 0 }, PORTRAIT_VERTICAL),
    ).toBeCloseTo(0);
  });
});
