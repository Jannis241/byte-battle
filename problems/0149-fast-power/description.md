Return `base` to the power of `exponent`, **modulo `1 000 000 007`**.

**Constraints:**

- `0 <= base <= 10⁹`
- `0 <= exponent <= 10¹⁵`
- `0⁰` counts as `1`.

The remainder keeps the numbers small: after each multiplication of two values below `1 000 000 007`, the product fits into a signed 64-bit integer, and its remainder is again below `1 000 000 007`.
