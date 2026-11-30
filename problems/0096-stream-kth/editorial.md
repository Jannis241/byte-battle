## Intuition

Once a value is smaller than the current `k`-th largest, it can never be the answer again – new values only push it further down. So only the **`k` largest values** matter, and the answer is the **smallest** of them. A min-heap of size `k` keeps exactly that set, with the answer at its top. This "min-heap of size k for the k largest" is the mirror image of Closest Points' max-heap of size k.

## Approach 1: Keep everything sorted

Store all values in a sorted list; insert each new value at its position and read index `len − k`.

**Complexity**

- Time: `O(n)` per `add` (shifting elements), `O(n log n)` to start.
- Space: `O(n)`

## Approach 2: Min-heap of size k

- Constructor: push all values, popping the minimum whenever the heap holds more than `k`.
- `add(val)`: push `val`; if the heap now holds more than `k` values, pop the minimum. Return the top.

**Complexity**

- Time: `O(log k)` per `add`, `O(n log k)` to start.
- Space: `O(k)`

## Common mistakes

- Using a max-heap of all values: the `k`-th largest is then buried inside it.
- Forgetting that the heap may hold fewer than `k` values at the start (`nums` can be short).
