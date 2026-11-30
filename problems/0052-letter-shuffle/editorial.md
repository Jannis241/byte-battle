## Intuition

The order of the letters does not matter, only **how often** each letter occurs. Whenever a problem says "in any order", think about counting or sorting.

## Approach 1: Sort and compare

Sort the letters of both strings. They are shuffles of each other exactly when the sorted strings are equal.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)` for the sorted copies.

## Approach 2: Count letters

If the lengths differ, the answer is `false`. Otherwise keep 26 counters: add one for every letter of `a`, subtract one for every letter of `b`. The strings are shuffles of each other exactly when every counter is back at `0`.

**Complexity**

- Time: `O(n)`
- Space: `O(1)` – 26 counters, no matter how long the strings are.

## Common mistakes

- Forgetting the length check: with counters only for letters of `a`, extra letters in `b` might go unnoticed.
- Using a set instead of counts: `"aab"` and `"abb"` contain the same *set* of letters, but they are not shuffles of each other.
