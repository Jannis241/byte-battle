## Intuition

The search tree property means **in-order traversal visits values in sorted order**: everything in the left subtree is smaller than the node, everything in the right subtree larger. So "k-th smallest" is "k-th node of the in-order traversal" – and an iterative traversal can stop as soon as it gets there.

## Approach 1: Collect and sort

Collect all values with any traversal, sort, take index `k − 1`.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)`

## Approach 2: Iterative in-order traversal

```
stack, node = [], root
while True:
    while node:              # go as far left as possible
        stack.append(node)
        node = node.left
    node = stack.pop()       # the next value in sorted order
    k -= 1
    if k == 0: return node.val
    node = node.right
```

**Complexity**

- Time: `O(h + k)` – descend once, then visit `k` nodes.
- Space: `O(h)`

## Follow-up

If the tree changes often and you ask for the k-th smallest many times, store the **size of every subtree** in its node. Then at each node you know whether the answer is on the left (`k <= size(left)`), the node itself, or on the right (look for `k − size(left) − 1` there) – `O(h)` per query.

## Common mistakes

- Using pre-order or level order – they are not sorted.
- Counting `k` from 0 and returning one node too late.
