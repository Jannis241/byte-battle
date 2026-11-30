## Intuition

The minute at which a fruit rots is its **distance** to the nearest rotten fruit – and shortest distances in an unweighted grid are what breadth-first search computes. Since all rotten fruit spreads at the same time, start the BFS from **all of them at once** (multi-source BFS): the queue then holds the cells in order of their distance to the nearest source.

## Approach 1: Simulate minute by minute

Each minute, scan the grid, find fresh fruit next to rotten fruit and rot them (collect first, then apply). Stop when nothing changes.

**Complexity**

- Time: `O((m · n)²)` – a winding chain of fruit can take `m · n / 2` minutes, each costing a full scan.
- Space: `O(m · n)`

## Approach 2: Multi-source BFS

1. Put every rotten cell into the queue and count the fresh ones.
2. Process the queue one **level** at a time; each level is one minute. For each cell, rot its fresh neighbours, decrement the fresh count and enqueue them.
3. When the queue is empty: return `-1` if fresh fruit remains, else the number of levels that rotted something.

**Complexity**

- Time: `O(m · n)` – each cell enters the queue at most once.
- Space: `O(m · n)`

## Common mistakes

- Running a separate BFS from each rotten fruit and taking the maximum – the sources work simultaneously, so use one BFS.
- Counting the last level, which rots nothing, as an extra minute.
- Returning `-1` when there is no fresh fruit at all – the answer is `0`.
