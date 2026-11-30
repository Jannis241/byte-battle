## Intuition

Three kinds of groups, 27 groups in total, and the question for each is the same as in a "repeat check": has this digit been seen before *in this group*? The only new part is mapping a cell to its box.

## Approach 1: Check every group separately

Check the 9 rows, then the 9 columns, then the 9 boxes, each with a fresh set of seen digits.

**Complexity**

- Time: `O(81 · 3)` – constant for a 9 × 9 board.
- Space: `O(9)`

## Approach 2: One pass with 27 sets

Walk over every cell once. For a digit `d` in cell `(r, c)`, the box is `b = (r / 3) · 3 + c / 3`. If `d` is already in `rows[r]`, `cols[c]` or `boxes[b]`, the board is invalid; otherwise add it to all three.

The sets can be 9-bit masks: digit `d` is bit `1 << (d − 1)`, a test is `mask & bit`, adding is `mask |= bit`.

**Complexity**

- Time: `O(81)`
- Space: `O(27)`

For a general `n² × n²` board both approaches take `O(n⁴)` time – linear in the number of cells.

## Common mistakes

- Box index: `r / 3 * 3 + c / 3`, not `r / 3 + c / 3` (which mixes up boxes).
- Counting `'.'` as a digit.
- Trying to *solve* the board – the task only asks about the filled cells.
