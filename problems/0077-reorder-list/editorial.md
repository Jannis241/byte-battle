## Intuition

Reading the result in order alternates between the **front half** going forward and the **back half going backwards**. A singly linked list cannot be read backwards – but it can be reversed. So the problem decomposes into three classic list operations: find the middle, reverse a list, merge two lists.

## Approach 1: Array of nodes

Put all nodes into an array, then relink them with two indices from both ends.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Approach 2: Middle, reverse, merge

1. **Middle:** move `slow` one step and `fast` two steps until `fast` cannot move; `slow` ends at the last node of the first half.
2. **Cut and reverse:** detach `second = slow.next`, set `slow.next = null`, and reverse `second`.
3. **Merge alternately:** take one node from the first half, then one from the reversed second half, until the second half is used up.

For odd lengths the first half is one node longer, which puts the middle node last – as required.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Not cutting the first half: the old link from the middle into the second half creates a cycle.
- Building a new list instead of relinking: it works, but needs `O(n)` extra memory.
