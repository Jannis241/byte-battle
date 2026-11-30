## Intuition

The `k`-th node from the end is `k` nodes behind the end. Send a lead pointer `k` nodes ahead, then move both together: when the lead reaches the end, the trailing pointer stands right before the node to remove. A dummy node in front of the head handles the case that the head itself is removed.

## Approach 1: Count first

Count the `n` nodes. The node to remove is the `(n − k)`-th node from the front (0-based), so walk to its predecessor and skip it: `prev.next = prev.next.next`. If `n − k = 0`, the head itself goes and its successor is the new head.

**Complexity**

- Time: `O(n)` – two passes.
- Space: `O(1)`

## Approach 2: Lead and trail pointer

Put a dummy node in front of the head; it is the predecessor of every real node, including the head.

1. Let `lead` start at the head and move it `k` nodes forward.
2. Let `trail` start at the dummy and move `lead` and `trail` together until `lead` falls off the end.
3. Now `trail` is exactly the predecessor of the k-th node from the end: remove it with `trail.next = trail.next.next`.
4. Return `dummy.next` – which is the new head if the old head was removed.

The gap of `k` nodes between the two pointers stays the same the whole time, which is why `trail` stops at the right place.

**Complexity**

- Time: `O(n)` – one pass.
- Space: `O(1)`

## Common mistakes

- Not handling the removal of the head – with a dummy node it needs no special case.
- An off-by-one between "stand on the node" and "stand before the node" – to unlink a node you need its predecessor.
- Returning the old `head` after it was removed.
