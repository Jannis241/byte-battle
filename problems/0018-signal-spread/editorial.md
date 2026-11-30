## Intuition

The time a node receives the signal is the length of its **shortest path** from the source, with link times as weights. All times are non-negative, so Dijkstra's algorithm applies: always finish the closest node not yet finished. The answer is the largest of these shortest times – or `-1` if some node is never reached.

A node receives the signal exactly at the length of its **shortest path** from `source` (forwarding is immediate). The answer is the maximum of these shortest distances, or `-1` if some node is unreachable.

## Approach 1: Bellman–Ford

Start with `dist[source] = 0` and `∞` elsewhere. Relax every link (`dist[to] = min(dist[to], dist[from] + time)`) over and over; after `n - 1` rounds all shortest distances are final, because a shortest path has at most `n - 1` links. Stop early when a round changes nothing.

**Complexity**

- Time: `O(n · m)` for `m` links.
- Space: `O(n)`

## Approach 2: Dijkstra with a priority queue

Since all times are non-negative, the unfinished node with the smallest tentative distance is already final. Keep a min-priority queue of `(distance, node)`:

1. pop the smallest entry; if the node is already final, skip it (it is an outdated entry);
2. mark it final and relax its outgoing links, pushing every improved neighbour.

Pushing a node again instead of decreasing its key keeps the queue simple; outdated entries are skipped when they are popped.

The longest path has at most `n - 1` links of `10⁴` ms each, so all distances fit into 32-bit integers.

**Complexity**

- Time: `O((n + m) log m)`
- Space: `O(n + m)`

## Common mistakes

- Using BFS: it counts links, not milliseconds.
- Treating links as two-way – they are one-way.
- Processing outdated heap entries: skip an entry when its time is larger than the known time of its node.
