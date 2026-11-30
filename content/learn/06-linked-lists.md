---
title: Linked Lists
topic: linked-list
summary: Rewire next pointers in place, use a dummy head and let two pointers find positions for you.
problems: reverse-list, list-middle, drop-from-end, merge-sorted-lists, lru-cache
---
A singly linked list is a chain of nodes, each with a value and a `next` reference. There is no index access: reaching the k-th node takes k steps. In exchange, inserting or removing a node you already hold is **O(1)**.

## Rewiring

Most list problems are about changing `next` pointers without losing the rest of the list. Save what you are about to overwrite:

```python
prev, cur = None, head
while cur:
    nxt = cur.next      # remember the rest
    cur.next = prev     # turn the pointer around
    prev, cur = cur, nxt
return prev
```

## The dummy head

When the head itself might change (removing the first node, merging lists), start from a dummy node in front of it. Every real node then has a predecessor, and you return `dummy.next` at the end.

## Two pointers on lists

- **Middle:** `slow` moves one node, `fast` two. When `fast` runs out, `slow` is in the middle.
- **n-th from the end:** move `fast` n nodes ahead first, then move both together.

## Merging

Merging two sorted lists takes the smaller head each time. For `k` lists, a min-heap of the current heads (or merging in pairs, like merge sort) gives **O(N log k)** for `N` nodes in total.

## In Rust and C

- Rust uses `Option<Box<ListNode>>`; `take()` moves a link out and leaves `None`, which makes rewiring safe.
- In C, remember that you own every node you allocate; the judge only reads the list you return.

## Complexity

Traversals are **O(n)**; rewiring needs only **O(1)** extra space.
