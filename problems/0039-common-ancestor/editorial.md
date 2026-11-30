## Intuition

Ask every subtree one question: does it contain `p` or `q`? A post-order traversal returns the answer upwards. The first node where the answer comes from both sides – or where the node is one of the two values and a child reports the other – is the lowest common ancestor; above it, the answer just gets passed on.

## Approach 1: Compare the two paths

Find the path from the root to `p` and the path from the root to `q` (for example with a DFS that keeps parent links). Walk both paths from the root while they agree; the last shared node is the answer.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Approach 2: One post-order traversal

Let every subtree report how many of the two targets it contains. Process a node after its children (post-order):

- `found = found(left) + found(right) + (1 if node.val is p or q else 0)`;
- the **first** node where `found` reaches 2 is the lowest common ancestor – every node above it also contains both targets, but is higher.

A recursive version is short; for a chain of 10⁴ nodes an explicit stack (or the large stack Byte Battle provides) keeps the recursion depth harmless.

**Complexity**

- Time: `O(n)`
- Space: `O(h)` for the traversal, `h` = height of the tree.

## Common mistakes

- Forgetting that a node can be its own ancestor: if `p` is above `q`, the answer is `p`.
- Using binary-search-tree logic (compare with values) on a general binary tree.
- Searching each subtree again for `p` and `q` at every node – `O(n²)` on a degenerate tree; one post-order pass answers it for all nodes at once.
