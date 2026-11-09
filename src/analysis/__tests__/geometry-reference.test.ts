import { lineAngleToReference, PORTRAIT_VERTICAL } from "../geometry";

describe("lineAngleToReference (unsigned line-to-line angle, 0..90 deg)", () => {
  const ref = { x: 1, y: 0 };

  it("returns 0 for a segment parallel to the reference", () => {
    expect(
      lineAngleToReference({ x: 0, y: 0 }, { x: 5, y: 0 }, ref),
    ).toBeCloseTo(0);
  });

  it("returns 90 for a segment perpendicular to the reference", () => {
    expect(
      lineAngleToReference({ x: 0, y: 0 }, { x: 0, y: 5 }, ref),
    ).toBeCloseTo(90);
  });

  it("returns 45 for a diagonal", () => {
    expect(
      lineAngleToReference({ x: 0, y: 0 }, { x: 3, y: 3 }, ref),
    ).toBeCloseTo(45);
  });

  it("does not depend on segment direction (a->b equals b->a)", () => {
    const a = { x: 2, y: 1 };
    const b = { x: 7, y: 4 };
    expect(lineAngleToReference(a, b, ref)).toBeCloseTo(
      lineAngleToReference(b, a, ref),
    );
  });

  it("does not depend on reference sign (up and down are the same line)", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 4, y: 1 };
    expect(lineAngleToReference(a, b, { x: 1, y: 0 })).toBeCloseTo(
      lineAngleToReference(a, b, { x: -1, y: 0 }),
    );
  });

  it("never exceeds 90 even for an obtuse vector angle", () => {
    // Vector angle to ref is 135 deg; as lines that is 45 deg
    expect(
      lineAngleToReference({ x: 0, y: 0 }, { x: -3, y: 3 }, ref),
    ).toBeCloseTo(45);
  });

  it("does not require a unit-length reference", () => {
    expect(
      lineAngleToReference({ x: 0, y: 0 }, { x: 3, y: 3 }, { x: 10, y: 0 }),
    ).toBeCloseTo(45);
  });

  it("returns NaN for a zero-length segment or reference", () => {
    expect(lineAngleToReference({ x: 1, y: 1 }, { x: 1, y: 1 }, ref)).toBeNaN();
    expect(
      lineAngleToReference({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 0 }),
    ).toBeNaN();
  });
});

describe("PORTRAIT_VERTICAL", () => {
  it("is the model x axis (sensor mounted sideways, verified with the nose test)", () => {
    expect(Math.abs(PORTRAIT_VERTICAL.x)).toBe(1);
    expect(PORTRAIT_VERTICAL.y).toBe(0);
  });
});
