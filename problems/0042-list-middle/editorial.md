## Intuition

Let one pointer move one node per step and another two nodes per step. When the fast pointer reaches the end, the slow one has covered half the distance – it stands in the middle. No counting pass is needed.

## Approach 1: Count, then walk

Walk the list once to count its `n` nodes, then walk again `n / 2` steps (integer division). For `n = 4` that lands on the third node – the second middle.

**Complexity**

- Time: `O(n)` – two passes.
- Space: `O(1)`

## Approach 2: Slow and fast pointer

Start two pointers at the head. In every step `slow` moves one node and `fast` moves two. When `fast` has reached the last node (odd length) or run past it (even length), `slow` has travelled half the distance:

```
slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
return slow
```

The same idea finds the start of a cycle or the k-th node from the end with a single pass.

**Complexity**

- Time: `O(n)` – one pass.
- Space: `O(1)`

## Common mistakes

- Returning the **first** middle node for even lengths – the second one is asked for.
- Checking only `fast.next` and not `fast` itself (or the other way round), which crashes on one parity.
- Counting the nodes first: correct, but two passes.
