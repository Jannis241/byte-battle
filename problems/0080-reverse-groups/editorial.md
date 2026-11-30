## Intuition

Reversing a whole list is a standard loop. The difficulty here is purely **bookkeeping**: after reversing a group you must reconnect it to what came before and what comes after. A dummy node before the head, and a pointer to "the node before the current group", make every group look the same.

## Approach 1: Values in an array

Copy the values, reverse each full block of `k` in the array, and build a new list (or write the values back).

**Complexity**

- Time: `O(n)`
- Space: `O(n)` – and it changes values instead of links.

## Approach 2: Reverse group by group in place

Keep `before` (initially the dummy). Repeat:

1. Walk `k` nodes from `before.next`; if the list ends earlier, stop – the rest stays.
2. Let `first = before.next` and `after` be the node following the group.
3. Reverse the `k` nodes starting at `first`, linking the last reversed node to `after` (start the reversal with `prev = after`).
4. Connect: `before.next` = the old last node (the new group head). The old `first` is now the group's tail – set `before = first`.

Return `dummy.next`.

**Complexity**

- Time: `O(n)` – every node is visited twice (counting and reversing).
- Space: `O(1)`

## Common mistakes

- Reversing the leftover group of fewer than `k` nodes.
- Losing the rest of the list because the reversed group's tail is not linked to `after`.
