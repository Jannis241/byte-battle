---
title: Math and Geometry
topic: math
summary: Grids as coordinates, digits as arithmetic, cycles in number sequences and powers by squaring.
problems: plus-one, happy-digits, spiral-walk, rotate-grid, zero-lines, fast-power, multiply-strings, square-counter
---
These problems rarely need a new data structure. They need a precise picture of what happens to indices, digits or coordinates – draw a small example before writing code.

## Grids as coordinates

A matrix cell `(r, c)` is just a pair of numbers, and many matrix tasks are formulas on those numbers:

- **Rotation by 90° clockwise** sends `(r, c)` to `(c, n − 1 − r)`. In place, split it into two reflections that are easy to do by swapping: transpose (`(r, c) ↔ (c, r)`), then reverse each row (Rotate the Picture).
- **Walking a spiral** means four boundaries – top, bottom, left, right – that move inwards after each side is walked (Spiral Walk).
- **Diagonals** have constant `r − c` (top-left to bottom-right) or constant `r + c` (the other direction).

## Using the input as storage

"O(1) extra space" often means the input stores your bookkeeping. In Zero Rows and Columns, the first row and column become the flag arrays, and two booleans remember what they originally contained. Order matters: read the flags before you overwrite the cells that hold them.

## Digits

`x % 10` is the last digit, `x // 10` drops it, `r * 10 + d` appends one. Numbers too long for any integer type are just arrays of digits – add and multiply them like on paper:

- **Plus One:** carry from the right; only an all-9 number grows by a digit.
- **Multiply Long Numbers:** digit `i` of `a` times digit `j` of `b` lands at position `i + j` counted from the right. Collect all products first, carry once at the end.

## Sequences that must repeat

If a process maps numbers to numbers within a bounded range, it must eventually repeat and then cycle. Happy Digits is a linked list in disguise – detect the cycle with a set, or with Floyd's slow and fast pointers in `O(1)` space.

## Powers by squaring

`x²ᵏ = (xᵏ)²`, so a power needs only `O(log e)` multiplications: square in every step and multiply into the result when the current bit of the exponent is 1 (Fast Power). With a modulus, reduce after **every** multiplication: `(a · b) mod m = ((a mod m) · (b mod m)) mod m` keeps all values small.

## Geometry by counting

Axis-aligned squares are fixed by two diagonal corners. Instead of searching for four points, fix the query point and one diagonal partner, then **look up** the other two corners in a hash map of counts (Square Counter). The pattern – fix what determines the shape, look up the rest – also counts rectangles and right triangles.

## Overflow

Products and sums grow fast. Know your limits (`2³¹ − 1 ≈ 2.1 · 10⁹`, `2⁶³ − 1 ≈ 9.2 · 10¹⁸`) and check the largest intermediate value, not just the answer.
