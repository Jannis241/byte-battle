## Intuition

The balance condition at a node needs the **heights** of its subtrees, and heights are naturally computed bottom-up. If the recursion returns the height anyway, the balance check comes for free at every node – one traversal instead of recomputing heights again and again. Returning extra information from a recursive call is a standard trick for tree problems.

## Approach 1: Height at every node

For every node, compute the heights of both subtrees with a separate function and compare.

**Complexity**

- Time: `O(n log n)` for balanced trees (every node is counted once per ancestor), up to `O(n²)` when an imbalance sits deep in a tall tree.
- Space: `O(h)`

## Approach 2: Bottom-up with a sentinel

```
def height(node):
    if node is None: return 0
    left = height(node.left)
    if left < 0: return -1
    right = height(node.right)
    if right < 0 or abs(left - right) > 1: return -1
    return 1 + max(left, right)
```

The tree is balanced exactly when `height(root) >= 0`. An iterative post-order traversal does the same without recursion.

**Complexity**

- Time: `O(n)`
- Space: `O(h)`

## Common mistakes

- Checking the condition only at the root – every node must be balanced.
- Confusing "balanced" with "complete": a balanced tree may have gaps.
