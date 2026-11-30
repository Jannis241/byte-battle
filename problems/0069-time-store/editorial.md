## Intuition

"The latest entry at or before time `t`" is a predecessor search – and predecessor searches in a sorted list are binary searches. The data happens to be sorted for free: timestamps only grow, so appending keeps every key's history in order.

## Approach 1: Scan the history

Store all `(timestamp, value)` pairs per key; for `get`, walk backwards through the key's history until a timestamp `<= t` appears.

**Complexity**

- `set`: `O(1)`; `get`: `O(n)` for a key with `n` entries – quadratic over many calls.
- Space: `O(n)`

## Approach 2: Hash map of sorted lists + binary search

- `set`: append `(timestamp, value)` to `store[key]` – the list stays sorted.
- `get`: in `store[key]`, binary-search the first entry with timestamp `> t`; the entry right before it is the answer (or `""` if there is none).

**Complexity**

- `set`: `O(1)` amortized; `get`: `O(log n)`.
- Space: `O(n)`

## Common mistakes

- Returning the entry at the found position instead of the one **before** it.
- Forgetting the case where `t` is earlier than every `set` of the key, or the key does not exist at all.
