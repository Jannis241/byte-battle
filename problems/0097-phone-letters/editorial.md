## Intuition

This is the simplest form of backtracking: a fixed number of **decisions** (one per digit), each with a few **options** (the letters). The decisions form a tree – level `i` chooses the letter for `digit i` – and every leaf is one answer. Backtracking walks this tree depth-first: choose, recurse, undo the choice, try the next option. Subsets, permutations and the combination problems all follow the same skeleton.

## Approach 1: Extend partial words level by level

Start with `[""]`; for every digit replace the list by every word in it followed by each letter of the digit.

**Complexity**

- Time: `O(4ⁿ · n)` – up to `4ⁿ` words of length `n`.
- Space: `O(4ⁿ · n)` for the lists (the answer itself has that size).

## Approach 2: Backtracking

```
def build(i, path):
    if i == len(digits):
        answer.append("".join(path)); return
    for letter in KEYS[digits[i]]:
        path.append(letter)       # choose
        build(i + 1, path)        # explore
        path.pop()                # undo
```

**Complexity**

- Time: `O(4ⁿ · n)`
- Space: `O(n)` besides the answer.

## Common mistakes

- Returning `[""]` instead of `[]` for an empty input.
- Forgetting that 7 and 9 have four letters.
