Design a cache that stores at most `capacity` key–value pairs and evicts the **least recently used** key when it runs out of space.

Implement the class `LRUCache`:

- `LRUCache(int capacity)` creates an empty cache that can hold `capacity` pairs.
- `int get(int key)` returns the value stored for `key`, or `-1` if the key is not in the cache.
- `void put(int key, int value)` stores `value` for `key`. If the key is already present, its value is replaced. If the key is new and the cache is full, first remove the key that was used least recently.

Both `get` and `put` count as a **use** of their key – also a `put` that only updates an existing key. A `get` for a missing key uses nothing.

`get` and `put` must each run in `O(1)` average time.

**Constraints:**

- `1 <= capacity <= 3000`
- `0 <= key <= 10⁴`
- `0 <= value <= 10⁵`
- At most `10⁵` calls are made to `get` and `put` in total.
