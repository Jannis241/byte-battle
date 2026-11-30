## Intuition

A window that covers `t` stays covering when it grows, and might stop covering when it shrinks. So for each right end there is a **smallest** good window, and its left end only ever moves forward as the right end moves forward. That monotonic behaviour is what makes a variable-size sliding window work: each character enters once and leaves once.

## Approach 1: Every substring

Check all start and end positions with incremental counts and keep the shortest covering one.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Sliding window with a "missing" counter

1. Count the characters of `t` in `need`; `missing = t.length`.
2. Move `right` over `s`. When `s[right]` is still needed (`need[c] > 0` before decrementing), `missing` decreases; always decrement `need[c]` (it may become negative for surplus characters).
3. While `missing == 0`, the window covers `t`: record it if it is **strictly** shorter than the best so far (this keeps the leftmost of equally short windows), then remove `s[left]`: increment `need`, and if it becomes positive, a needed character is missing again; move `left`.

**Complexity**

- Time: `O(n + m)` – each pointer moves at most `n` times.
- Space: `O(1)` – 52 (or 128) counters.

## Common mistakes

- Ignoring repetitions: `t = "aa"` needs two `a`s.
- Comparing the full count arrays for every window: correct but `O(52 · n)` – fine, though tracking `missing` is the classic trick.
- Updating the best window with `<=`, which returns the rightmost shortest window instead of the leftmost.
