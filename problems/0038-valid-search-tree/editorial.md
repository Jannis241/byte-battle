## Intuition

It is not enough to compare each node with its two children: a value deep in the left subtree must also be smaller than every ancestor it lies to the left of. Pass the allowed range **down**: the root may be anything, its left child must be below the root, and so on – every node tightens the range for its subtree. Alternatively, an in-order traversal of a search tree yields strictly increasing values.

## Approach 1: Compare every node with its whole subtree

For each node, collect all values of its left and right subtree and check that they lie on the correct side.

**Complexity**

- Time: `O(n²)` for a chain-shaped tree.
- Space: `O(n)`

## Approach 2: Pass the allowed range down

Every node has a range of allowed values `(low, high)` that its ancestors impose. The root may have any value. Going to the **left** child of `x` keeps `low` and lowers `high` to `x.val`; going **right** raises `low` to `x.val` and keeps `high`.

The tree is valid if every node satisfies `low < node.val < high`.

Two details:

- The values span the whole 32-bit range, so "no limit" cannot be written as `INT_MIN`/`INT_MAX` – a node with value `2³¹ − 1` would wrongly fail. Use 64-bit bounds, `None`, or flags.
- A chain of 10⁴ nodes means 10⁴ nested calls. Byte Battle runs solutions with a large stack; an explicit stack avoids the question altogether.

**Complexity**

- Time: `O(n)`
- Space: `O(h)` for the recursion, `h` = height of the tree.

## Approach 3: In-order traversal

An in-order traversal (left subtree, node, right subtree) of a search tree produces its values in increasing order – and only a search tree does. Traverse with an explicit stack and check that every value is strictly larger than the previous one.

## Common mistakes

- Checking only parent and child – `[5, 1, 6, null, null, 3, 7]` passes that test but is not a search tree.
- Using `<=` – equal values are not allowed here.
- Initialising the bounds with the smallest/largest 32-bit values, which breaks for nodes holding exactly those values; use "no bound" instead.
