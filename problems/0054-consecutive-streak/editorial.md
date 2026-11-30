## Intuition

A streak is fully described by its smallest value. If you can recognise the start of a streak in `O(1)` and walk each streak only once, you get linear time.

## Approach 1: Walk up from every value

For each value `x`, count how long `x, x + 1, …` continues by searching the array for each next value.

**Complexity**

- Time: `O(n²)` or worse – every lookup scans the array.
- Space: `O(1)`

## Approach 2: Sort

Sort, skip duplicates, and count runs where each value is one more than the previous one.

**Complexity**

- Time: `O(n log n)`
- Space: `O(1)` to `O(n)`

## Approach 3: Hash set and streak starts

Put all values into a set. A value `x` **starts** a streak exactly when `x − 1` is not in the set. For every start, walk upwards (`x + 1`, `x + 2`, …) while the values exist, and record the length.

Each value is visited at most twice: once in the outer loop, once while walking up from the start of its own streak – values in the middle of a streak never start a walk. So the total work is linear.

**Complexity**

- Time: `O(n)` on average.
- Space: `O(n)` for the set.

## Common mistakes

- Walking up from **every** value instead of only from streak starts makes the hash-set version quadratic again (think of `1, 2, …, 10⁵`).
- Duplicates must not lengthen a streak.
- An empty array has a longest streak of `0`.
