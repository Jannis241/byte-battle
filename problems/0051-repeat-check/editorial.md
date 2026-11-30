## Intuition

The question "have I seen this value before?" comes up in countless problems. Asking it naively means looking back at everything again; remembering what you have seen makes the answer instant.

## Approach 1: Compare all pairs

Check every pair `i < j` for `nums[i] == nums[j]`.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Sort first

After sorting, equal values stand next to each other, so one pass comparing neighbours finds a repeat.

**Complexity**

- Time: `O(n log n)`
- Space: `O(1)` to `O(n)`, depending on the sort.

## Approach 3: Hash set

Walk through the array with a set of the values seen so far. If the current value is already in the set, it is a repeat; otherwise add it. In C, which has no hash set, sorting (approach 2) is the usual choice.

**Complexity**

- Time: `O(n)` on average.
- Space: `O(n)`

## Common mistakes

- Returning `false` too early: a value is only "unique" after the **whole** array has been checked.
- In C, a comparison function `return a - b` overflows for values like `10⁹` and `-10⁹`; compare with `(a > b) - (a < b)`.
