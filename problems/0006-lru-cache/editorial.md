## Intuition

Two needs pull in different directions: finding a key fast (a hash map) and knowing which key was used least recently (an order). A doubly linked list keeps the order and lets you move or remove a node in `O(1)` – if you can reach the node directly. So the map stores **nodes**, not values: the map finds the node, the list reorders it.

## Approach 1: A list ordered by use

Store the pairs in a plain list, least recently used first. `get` searches the key, moves the pair to the end and returns its value. `put` removes an existing pair (or, if the cache is full, the first pair) and appends the new one.

Searching and removing from the middle of a list both take linear time.

**Complexity**

- Time: `O(capacity)` per call.
- Space: `O(capacity)`

## Approach 2: Hash map + doubly linked list

We need two things in constant time:

1. find the entry of a key – a **hash map** from key to entry;
2. know the least recently used entry and move any entry to the "most recent" position – a **doubly linked list** ordered by last use. A doubly linked node can be unlinked in `O(1)` because it knows both neighbours.

So every entry is a list node holding key and value, and the map points from key to node:

- `get(key)`: look the node up. If present, unlink it and re-insert it at the most-recent end, then return its value.
- `put(key, value)`: if the key exists, update the value and move the node to the most-recent end. Otherwise, if the cache is full, remove the node at the least-recent end *and its key from the map*; then insert a new node at the most-recent end and add it to the map.

A sentinel node that is both "before the first" and "after the last" element removes all special cases for empty lists. The node must store its key – otherwise the map entry of an evicted node could not be deleted.

In Python, `collections.OrderedDict` already combines both structures (`move_to_end`, `popitem(last=False)`).

**Complexity**

- Time: `O(1)` average per call.
- Space: `O(capacity)`

## Common mistakes

- Forgetting that `get` is a use too – a read must move the key to the front.
- Updating the value of an existing key without moving it, or evicting when the key already exists.
- Removing a node from the list but not from the map (or the other way round).
