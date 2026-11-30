## Intuition

Build an ordering position by position: the first position can hold any value, the second any value not used yet, and so on. Backtracking tries each unused value, recurses, and undoes the choice – every leaf of the recursion is one of the `n!` orderings.

## Approach 1: Generate all sequences, keep the orderings

Generate every sequence of length `n` over the `n` values (with repetition) – `nⁿ` of them – and keep those that use every value exactly once. For `n = 8` that is 16.7 million sequences for 40 320 orderings.

**Complexity**

- Time: `O(nⁿ · n)`
- Space: `O(n)` besides the answer.

## Approach 2: Backtracking

Fill the positions one after the other. At each position try every value that is not used yet, recurse for the next position, then undo the choice:

```
def place(path):
    if len(path) == n:
        result.append(path.copy())
        return
    for i in range(n):
        if not used[i]:
            used[i] = True
            path.append(nums[i])
            place(path)
            path.pop()
            used[i] = False
```

Every leaf of the search tree is an ordering, and no branch ends without one, so no work is wasted. Remember to append a **copy** of `path` – the list keeps changing afterwards.

A variant without the `used` array swaps the chosen value into the current position and swaps it back afterwards.

**Complexity**

- Time: `O(n! · n)` – `n!` orderings of `n` values each; that is also the size of the output.
- Space: `O(n)` for the recursion besides the answer.

## Common mistakes

- Appending the current list itself instead of a copy.
- Forgetting to undo the "used" mark after the recursive call.
- Generating all `nⁿ` sequences and filtering – much slower than skipping used values.
