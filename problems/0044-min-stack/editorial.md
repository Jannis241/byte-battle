## Intuition

The minimum only changes when an element is pushed or popped. If every entry also stores the minimum of itself **and everything below it**, the current minimum is always on top – and popping automatically restores the previous minimum.

## Approach 1: Scan for the minimum

Use a normal stack and let `getMin` look at every element.

**Complexity**

- `push`, `pop`, `top`: `O(1)`; `getMin`: `O(n)` – with many elements and many `getMin` calls about 10⁵ · 10⁵ steps.

## Approach 2: Store the running minimum with every entry

The minimum of a stack only depends on the elements **below and including** the top – and those never change while they are covered. So when pushing `val`, also store `min(val, current minimum)` next to it:

| operation | stack (value, minimum) |
| --- | --- |
| push 5 | (5, 5) |
| push 2 | (5, 5) (2, 2) |
| push 8 | (5, 5) (2, 2) (8, 2) |
| pop | (5, 5) (2, 2) |

- `getMin` returns the minimum stored at the top,
- `pop` removes the pair – the minimum below is restored automatically.

Two separate arrays (values and minimums) work the same way. A variant keeps a second stack that only receives values `<=` the current minimum; it saves memory when the minimum rarely changes.

**Complexity**

- Time: `O(1)` for every operation.
- Space: `O(n)`

## Common mistakes

- Keeping a single `min` variable: after popping the minimum, the previous minimum is lost.
- A second stack that only pushes strictly smaller values but pops on equality – duplicates of the minimum break it.
- Forgetting that values can be as small as −2³¹ when choosing a sentinel.
