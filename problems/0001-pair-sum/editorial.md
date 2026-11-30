## Intuition

For each element, the partner it needs is fixed: `target - nums[j]`. The brute force asks "which earlier element is that partner?" by scanning everything before `j` again. A hash map **remembers** every value already passed together with its position, so the question becomes a single lookup. Trading memory for time like this – store what you have seen so you never search for it twice – is the most common first step from `O(n²)` to `O(n)`.

## Approach 1: Check every pair

Try all pairs `i < j` and return the first one whose values add up to `target`.

This is easy to get right, but the number of pairs grows quadratically: for `n = 10⁵` there are about `5·10⁹` of them.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: One pass with a hash map

Walk through the array once. When we reach position `j`, the value that would complete the pair is `need = target - nums[j]`. If an earlier position `i` holds `need`, then `[i, j]` is the answer, and `i < j` holds automatically.

To answer "did `need` appear before, and where?" in constant time, keep a hash map from value to index of every element already passed. The order of operations matters:

1. look up `target - nums[j]`,
2. only then store `nums[j] → j`.

Looking up first guarantees that an element is never paired with itself, while two equal values at different positions are still found (see Example 2).

What if a value occurs several times and the map only remembers one position? That can never hide the answer: if `nums[i]` occurred at another position `k < j` as well, then `(k, j)` would be a second valid pair – but the pair is unique.

No overflow can happen in 32-bit arithmetic: `target - nums[j]` lies between `-2·10⁹` and `2·10⁹`.

**Complexity**

- Time: `O(n)` on average – one hash map lookup and insert per element.
- Space: `O(n)` for the map.

## Approach 3: Sort, then two pointers

Sort the *positions* by their values. Put one pointer at the smallest and one at the largest value. If their sum is too small, move the left pointer right; if it is too large, move the right pointer left. Because exactly one pair matches, the pointers meet it before they cross. Finally return the two original positions in increasing order.

This avoids a hash map, which is handy in C.

**Complexity**

- Time: `O(n log n)` for sorting.
- Space: `O(n)` for the sorted positions.

## Common mistakes

- Inserting `nums[j]` into the map before looking up its partner: with `target = 2 · nums[j]`, the element would be paired with itself.
- Returning values instead of positions, or the positions in the wrong order (`i` must come first).
- Sorting first and forgetting that sorting destroys the original positions – keep `(value, index)` pairs if you sort.
