## Intuition

Every element is either in a subset or not – two choices per element, `2ⁿ` subsets in total. Backtracking walks through these choices one element at a time; the "grow the list" approach takes all subsets found so far and adds a copy of each with the new element; bitmasks number the subsets `0 … 2ⁿ − 1` directly.

A set with `n` elements has `2ⁿ` subsets: every element is independently in or out. Any correct method therefore produces `2ⁿ` lists with `n/2` elements on average.

## Approach 1: Backtracking

Walk through the elements recursively. At index `i` there are two branches – leave `nums[i]` out, or put it into the current subset – before continuing with `i + 1`. When `i == n`, record a copy of the current subset.

**Complexity**

- Time: `O(n · 2ⁿ)` – `2ⁿ` subsets, each copied in `O(n)`.
- Space: `O(n)` for the recursion (plus the output).

## Approach 2: Grow the list

Start with `[[]]`. For each number `x`, take every subset collected so far and add a copy with `x` appended. After processing all numbers, every combination of in/out decisions is present exactly once.

**Complexity**

- Time: `O(n · 2ⁿ)`
- Space: `O(n · 2ⁿ)` for the output.

## Approach 3: Bitmasks

Each integer `mask` from `0` to `2ⁿ - 1` describes one subset: `nums[i]` belongs to it exactly when bit `i` of `mask` is set. This is a compact non-recursive way to enumerate them, convenient in C and Rust.

**Complexity**

- Time: `O(n · 2ⁿ)`
- Space: `O(n · 2ⁿ)` for the output.

## Common mistakes

- Appending the current list itself instead of a **copy** – all entries end up as the same (finally empty) list.
- Forgetting the empty subset.
- Iterating over the result list while appending to it, which never terminates in some languages.
