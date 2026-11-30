## Intuition

With only three different values you do not need a general sorting algorithm. Keeping **regions** of the array with an invariant – "everything left of `low` is 0, everything right of `high` is 2" – is a powerful in-place technique (it is also the partition step of quicksort).

## Approach 1: Counting

Count the 0s, 1s and 2s, then overwrite the array: first that many 0s, then 1s, then 2s.

**Complexity**

- Time: `O(n)` – two passes.
- Space: `O(1)`

## Approach 2: Three pointers (Dutch national flag)

Maintain:

- `colors[0 … low−1]` are all 0,
- `colors[low … mid−1]` are all 1,
- `colors[mid … high]` are not looked at yet,
- `colors[high+1 …]` are all 2.

Start with `low = mid = 0`, `high = n − 1`, and while `mid <= high`:

- `0`: swap `colors[mid]` with `colors[low]`, advance both `low` and `mid`;
- `1`: advance `mid`;
- `2`: swap `colors[mid]` with `colors[high]`, decrease `high` – but **do not** advance `mid`: the value that came from `high` has not been looked at.

**Complexity**

- Time: `O(n)` – one pass.
- Space: `O(1)`

## Common mistakes

- Advancing `mid` after swapping with `high`: an unseen 0 or 2 may end up in the middle.
- Using `mid < high` as the loop condition, which leaves the last unknown element unchecked.
