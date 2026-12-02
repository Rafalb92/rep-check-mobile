import { mean, median, percentile } from "../stats";

describe("median", () => {
  it("returns the middle value for an odd count", () => {
    expect(median([5, 1, 3])).toBe(3);
  });

  it("averages the two middle values for an even count", () => {
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it("does not mutate the input", () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
  });

  it("returns null for an empty array", () => {
    expect(median([])).toBeNull();
  });
});

describe("percentile (nearest rank)", () => {
  it("returns min and max at 0 and 1", () => {
    expect(percentile([3, 1, 2], 0)).toBe(1);
    expect(percentile([3, 1, 2], 1)).toBe(3);
  });

  it("returns null for an empty array", () => {
    expect(percentile([], 0.5)).toBeNull();
  });
});

describe("mean", () => {
  it("ignores null values", () => {
    expect(mean([1, null, 3])).toBe(2);
  });

  it("returns null when there are no values", () => {
    expect(mean([null, null])).toBeNull();
  });
});
