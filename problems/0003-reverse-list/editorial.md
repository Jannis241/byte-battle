## Intuition

Reversing means turning every `next` pointer around. Walking forward, the only danger is losing the rest of the list the moment you overwrite `cur.next` – so save it first. Three pointers are enough: the part already reversed (`prev`), the current node, and the rest (`nxt`).

## Approach 1: Copy the values

Collect all values in an array, then build a new list from the array in reverse order.

This works, but it allocates a second list and an array although the existing nodes could simply be relinked.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the array and the new nodes.

## Approach 2: Turn the pointers around (iterative)

Keep two references: `prev`, the head of the part that is already reversed (initially empty), and `cur`, the first node that is not reversed yet. In every step:

1. remember `next = cur.next`,
2. point `cur.next` back to `prev`,
3. move on: `prev = cur`, `cur = next`.

When `cur` becomes empty, `prev` is the head of the fully reversed list. The step order matters: if `cur.next` were overwritten before it was saved, the rest of the list would be lost.

**Complexity**

- Time: `O(n)` – every node is visited once.
- Space: `O(1)`

## Approach 3: Recursion

Reverse the list that starts at `head.next` recursively. Its last node is the old `head.next`, so `head.next.next = head` appends the old head at the end; then cut `head.next = null`. The empty list and a single node are already reversed.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the call stack – one frame per node.

## Common mistakes

- Overwriting `cur.next` before saving it – the rest of the list is lost.
- Returning `head` at the end: after reversing, `head` is the last node; the new head is `prev`.
- Deep recursion on 10⁵ nodes: the iterative version needs no stack.
