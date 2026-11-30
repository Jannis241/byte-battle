## Intuition

The smallest remaining value is always at the front of one of the two lists, so the merged list can be built front to back by repeatedly taking the smaller head. This "merge" step is the heart of merge sort and of merging many lists.

## Approach 1: Collect and sort

Copy all values into an array, sort it, build a new list.

**Complexity**

- Time: `O((m + n) log(m + n))`
- Space: `O(m + n)`

## Approach 2: Merge with a dummy head

Create a `dummy` node and let `tail` point to it. While both lists are non-empty, attach the smaller head to `tail.next`, advance that list and `tail`. Finally attach whatever remains of the other list. Return `dummy.next`.

Taking the head of `a` when both values are equal keeps the merge **stable**.

**Complexity**

- Time: `O(m + n)`
- Space: `O(1)` – the existing nodes are relinked.

A recursive version (`merge(a, b)`: the smaller head followed by the merge of the rest) is elegant but uses `O(m + n)` stack.

## Common mistakes

- Forgetting to attach the leftover part of the longer list.
- Returning `dummy` instead of `dummy.next`.
