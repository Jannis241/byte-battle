## Intuition

Tracing a word is a path search with a constraint – no cell twice – which makes it a backtracking problem: walk forward while the letters match, **mark** the cell so the path cannot reuse it, and **unmark** it on the way back so other paths can use it. The search is exponential in the worst case, so cheap checks before and during the search matter.

## Approach 1: Enumerate all paths

List every simple path of the right length from every cell and compare its letters with the word. Correct, but it explores paths that went wrong at the first letter.

**Complexity**

- Time: exponential in the word length, for every start cell.

## Approach 2: Backtracking with early exits

```
def trace(r, c, i):
    if board[r][c] != word[i]: return False
    if i == len(word) - 1:     return True
    board[r][c] = '#'                       # mark as used
    found = any(trace(nr, nc, i + 1) for nr, nc in neighbours(r, c))
    board[r][c] = word[i]                   # unmark
    return found
```

Two cheap prunings before the search:

- **Letter counts:** if `word` needs more of some letter than the board has, return `false` at once.
- **Rarer end first:** if the last letter of `word` is rarer on the board than the first, search for the reversed word – fewer starting cells, fewer paths.

**Complexity**

- Time: `O(m · n · 3ᴸ)` – after the first step, each cell has at most 3 unused neighbours.
- Space: `O(L)` for the recursion.

## Common mistakes

- Forgetting to restore the cell after exploring – later paths then see a damaged board.
- Marking the cell before checking that it matches.
- Using a global "visited" set that is never cleared between start cells.
