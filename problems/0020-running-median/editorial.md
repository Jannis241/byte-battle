## Approach 1: Keep a sorted list

Insert every number at its sorted position (binary search, then shift the elements behind it). The median is read directly from the middle.

Shifting makes `add` linear in the number of stored values; with many calls that becomes slow.

**Complexity**

- Time: `O(n)` per `add`, `O(1)` per `median`.
- Space: `O(n)`

## Approach 2: Two heaps

Split the numbers into two halves:

- `low` – the smaller half, in a **max-heap** (its top is the largest of the small numbers),
- `high` – the larger half, in a **min-heap** (its top is the smallest of the large numbers).

Keep two invariants: every number in `low` is `<=` every number in `high`, and `low` has either the same number of elements as `high` or one more.

`add(num)`: push `num` into `low`, then move the top of `low` to `high` (this keeps the order invariant). If `high` is now larger than `low`, move its top back to `low`.

`median()`: if `low` is larger, its top is the median; otherwise the median is the average of both tops.

Compute the average in floating point (or in 64-bit integers before dividing) – `(a + b) / 2` in integer arithmetic would round.

Python only has a min-heap; store the negated values in `low` to turn it into a max-heap.

**Complexity**

- Time: `O(log n)` per `add`, `O(1)` per `median`.
- Space: `O(n)`
