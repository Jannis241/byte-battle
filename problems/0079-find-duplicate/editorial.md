## Intuition

Treat every index as a node with an edge `i → nums[i]`. Index 0 has no incoming edge (values are at least 1), every node has exactly one outgoing edge, and there are only `n` possible targets – so the walk `0 → nums[0] → nums[nums[0]] → …` must eventually repeat: it is a linked list with a **cycle**. The cycle's entrance is a node with two incoming edges – an index that two positions point to, i.e. the duplicate value. Finding a cycle entrance in `O(1)` memory is Floyd's algorithm.

## Approach 1: Compare all pairs

Check every pair for equal values.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Binary search on the value

Count how many values are `<= mid`. If there are more than `mid`, the duplicate is `<= mid` (pigeonhole); otherwise it is larger.

**Complexity**

- Time: `O(n log n)`
- Space: `O(1)`

## Approach 3: Floyd's cycle detection

1. `slow = nums[0]`, `fast = nums[nums[0]]`; move `slow` one step and `fast` two steps until they meet – inside the cycle.
2. Put `slow` back to `0` and move both one step at a time; they meet at the **entrance**, which is the duplicate.

Why step 2 works: if the path to the entrance has length `μ` and the meeting point is `k` steps into the cycle of length `λ`, then `μ + k` is a multiple of `λ`. So walking `μ` more steps from the meeting point lands exactly on the entrance – the same place the second pointer reaches after `μ` steps from the start.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Starting both pointers at index 0 and comparing before moving – they are equal at the start.
- Returning the meeting point of phase 1 instead of running phase 2.
