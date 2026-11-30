## Intuition

When a new value enters the window, every **older and smaller** value becomes useless: it leaves the window earlier and is smaller, so it can never be the maximum again. Throwing those away leaves a list whose values **decrease** from oldest to newest – and its oldest element is the current maximum. A deque supports exactly the operations this needs at both ends.

## Approach 1: Maximum of every window

For each of the `n − k + 1` windows, scan its `k` values.

**Complexity**

- Time: `O(n · k)` – up to 2.5 · 10⁹ steps.
- Space: `O(1)` besides the answer.

## Approach 2: Max-heap with lazy deletion

Push `(value, index)` into a max-heap; before reading the top, pop entries whose index has left the window.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)`

## Approach 3: Monotonic deque

Keep a deque of **indices** with decreasing values. For each index `i`:

1. pop from the **back** while `nums[back] <= nums[i]` – they are useless now;
2. push `i` at the back;
3. pop from the **front** if it is `<= i − k` (it left the window);
4. once `i >= k − 1`, the front is the maximum of the window ending at `i`.

Every index is pushed and popped at most once.

**Complexity**

- Time: `O(n)`
- Space: `O(k)`

## Common mistakes

- Storing values instead of indices – then you cannot tell when the front has left the window.
- Recording answers before the first window is complete (`i < k − 1`).
