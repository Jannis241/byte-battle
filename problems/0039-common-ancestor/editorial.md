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
