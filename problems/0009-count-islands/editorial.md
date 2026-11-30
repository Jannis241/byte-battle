## Intuition

An island is a connected group of land cells – a component of a graph whose nodes are cells and whose edges join neighbouring land. Every time you find land that has not been visited yet, you have found a new island; flood it completely (BFS or DFS) and mark it, so that none of its cells counts again.

Treat the land cells as the nodes of a graph, with an edge between land cells that share a side. The islands are exactly the connected components of this graph.

## Approach 1: Union-find

Give every land cell its own set. For each land cell, merge its set with the sets of its right and lower land neighbours. Each merge of two different sets reduces the number of islands by one; the number of sets left at the end is the answer.

With path compression the operations are almost constant time.

**Complexity**

- Time: `O(m·n·α(m·n))` – practically linear.
- Space: `O(m·n)` for the parent array.

## Approach 2: Flood fill (BFS)

Scan the grid row by row. When you meet a land cell that has not been visited, you have found a new island: count it and visit the whole island with a breadth-first search, marking every cell you reach (for example by overwriting it with `'0'`). Later the scan skips those marked cells.

Depth-first search works the same way. A recursive DFS can go up to `m·n` levels deep (a winding, snake-shaped island), so an explicit queue or stack is the safer choice.

**Complexity**

- Time: `O(m·n)` – every cell is processed a constant number of times.
- Space: `O(m·n)` for the queue in the worst case.

## Common mistakes

- Marking cells as visited when they are taken from the queue instead of when they are added – cells get added many times.
- Counting diagonal neighbours: only up, down, left and right connect.
- Recursive DFS on a 300 × 300 grid of land can overflow the stack; an explicit stack or queue is safer.
