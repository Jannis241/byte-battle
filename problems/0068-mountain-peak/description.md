`heights` describes a mountain: the values **strictly increase** up to a single peak and then **strictly decrease**. The peak is neither the first nor the last element. Return the index of the peak.

Use `O(log n)` comparisons.

**Constraints:**

- `3 <= heights.length <= 10⁵`
- `-10⁹ <= heights[i] <= 10⁹`
- `heights` strictly increases up to the peak and strictly decreases after it
