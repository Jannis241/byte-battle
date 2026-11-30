## Intuition

A tree problem often has a two-line recursive answer once you state what the function returns for a subtree: "the mirror of a tree is its root with the mirrored right subtree on the left and the mirrored left subtree on the right." Trusting the recursive call for the subtrees – instead of tracing it – is the key habit for tree problems.

## Approach 1: Recursion

```
def mirror(node):
    if node is None: return None
    node.left, node.right = mirror(node.right), mirror(node.left)
    return node
```

**Complexity**

- Time: `O(n)`
- Space: `O(h)` for the recursion, `h` = height (up to `n` for a chain).

## Approach 2: Iterative traversal

Put the root on a stack (or queue). For every node taken off, swap its children and push the non-empty ones. The order of visiting does not matter – every node just needs its two children swapped once.

**Complexity**

- Time: `O(n)`
- Space: `O(h)` with a stack, `O(w)` with a queue.

## Common mistakes

- Swapping and then recursing into `node.left` *and* `node.left` again (after the swap the names changed).
- Writing `node.left = mirror(node.right)` and then `node.right = mirror(node.left)` – the second line sees the *new* left child.
