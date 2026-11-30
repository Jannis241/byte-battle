## Intuition

"Find three" reduces to "find two" once the first value is fixed – and "find two that add up to a target" in a **sorted** array is the classic two-pointer walk. Sorting also brings equal values together, which makes skipping duplicates easy.

## Approach 1: All triples

Check every triple `i < j < k`, store sorted triples with sum 0 in a set to drop duplicates.

**Complexity**

- Time: `O(n³)` – 4.5 · 10⁹ triples for 3000 values.
- Space: `O(answer)`

## Approach 2: Sort, fix one value, two pointers

1. Sort `nums`.
2. For each index `i` (skipping `i` when `nums[i] == nums[i − 1]`, so each first value is used once):
   - look for two values in `nums[i+1 …]` summing to `−nums[i]` with `lo = i + 1` and `hi = n − 1`;
   - if `nums[lo] + nums[hi]` is too small, move `lo` right; if too large, move `hi` left;
   - on a match, record the triple, then move `lo` past all equal values (and `hi` likewise) so the same pair is not found again.
3. Once `nums[i] > 0`, stop – three positive numbers cannot sum to 0.

**Complexity**

- Time: `O(n²)` – `n` two-pointer walks of length `O(n)`.
- Space: `O(1)` besides the output (and the sort).

## Common mistakes

- Skipping duplicates only for the first value: `[-2, 0, 0, 2, 2]` would yield `[-2, 0, 2]` twice.
- Using a triple twice because one value appears once but is used at two positions – the pointers always point at different indices, the set-of-values shortcut does not.
