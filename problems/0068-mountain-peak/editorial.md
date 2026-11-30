## Intuition

Binary search does not need a sorted array – it needs a question whose answer flips **once**. Here: "is the next value smaller than this one?" is `false` on the way up and `true` from the peak on. The first index where it is true is the peak.

## Approach 1: Scan for the maximum

Walk until the next value is smaller.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Approach 2: Binary search on the slope

Search the first index `i` with `heights[i] > heights[i + 1]` in `[0, n − 1]`:

- `heights[mid] < heights[mid + 1]`: still climbing, the peak is right of `mid` → `lo = mid + 1`;
- otherwise `mid` is the peak or on the way down → `hi = mid`.

Because `mid < hi <= n − 1`, `mid + 1` is always a valid index.

**Complexity**

- Time: `O(log n)`
- Space: `O(1)`

The same idea finds *a* peak in any array where neighbours differ – it is guaranteed to end on a local maximum.

## Common mistakes

- Comparing `heights[mid]` with `heights[mid − 1]` and `heights[mid + 1]` at once and writing many special cases; one comparison is enough.
- Reading `heights[mid + 1]` when `mid` can be the last index (with an inclusive `hi`).
