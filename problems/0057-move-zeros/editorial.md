## Intuition

In-place array problems often use two indices moving in the **same direction**: a fast *read* index that looks at every element, and a slow *write* index that marks where the next kept element belongs.

## Approach 1: Bubble the zeros

Whenever a zero is followed by a non-zero value, swap them; repeat until nothing changes. Correct, but a zero at the front travels step by step through the whole array.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Read and write index

Keep `write = 0`. For each `read` from left to right: if `nums[read] != 0`, copy it to `nums[write]` and advance `write`. Afterwards everything from `write` to the end must be zero – fill it.

A variant swaps `nums[read]` and `nums[write]` instead of copying; then the zeros end up at the back automatically, and positions that already hold the right value are not written twice.

The order of the non-zero values is preserved because they are written in the order they are read.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Returning a new list in Python (`return nums + …`): the judge looks at `nums`, and rebinding the name does not change the caller's list. Assign into it, e.g. `nums[i] = …`.
- Forgetting to overwrite the tail with zeros in the copying version.
