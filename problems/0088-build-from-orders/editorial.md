## Intuition

Each traversal alone is ambiguous, but together they pin the tree down. Pre-order tells you **who the root is** (the first value); in-order tells you **what lies on which side** of it (everything before the root is the left subtree). Both subtrees are again contiguous pieces of the two arrays, so the same reasoning applies recursively – a typical divide-and-conquer.

## Approach 1: Recursion with search and slicing

`root = preorder[0]`; find its position `m` in `inorder`; the left subtree is `preorder[1 .. m]` with `inorder[0 .. m − 1]`, the right subtree the rest. Recurse on slices.

**Complexity**

- Time: `O(n²)` – searching and copying slices at every level for a chain-like tree.
- Space: `O(n²)` in the worst case for the slices.

## Approach 2: Index map and a moving pre-order pointer

- Build `pos[value] = index in inorder` once.
- Keep a global pointer `next` into `preorder`. `build(lo, hi)` builds the subtree whose in-order range is `[lo, hi)`: if empty, return null; otherwise take `preorder[next++]` as its root, look up `m = pos[root]`, then build the left subtree from `[lo, m)` **before** the right one from `[m + 1, hi)` – exactly the order in which pre-order lists them.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the map and recursion. (An iterative version with a stack exists, which is useful in languages with small call stacks.)

## Common mistakes

- Building the right subtree before the left one when using a shared pre-order pointer.
- Off-by-one errors in the slice boundaries: the left subtree has exactly `m − lo` nodes.
