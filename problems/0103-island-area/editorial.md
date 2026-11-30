## Intuition

A grid is a graph in disguise: every cell is a node, and neighbouring land cells are connected. An island is a **connected component**, and its area is the component's size. A flood fill from each not-yet-visited land cell explores one whole component and can count it on the way.

## Approach 1: Union-find

Union every land cell with its land neighbours, keeping the size of each set; the answer is the largest size.

**Complexity**

- Time: `O(m · n · α(m · n))` – practically linear.
- Space: `O(m · n)`

## Approach 2: Flood fill

For every land cell that is not visited yet, push it on a stack, mark it, and count while popping: each popped cell pushes its unvisited land neighbours. Keep the maximum count.

Marking can be done by overwriting the cell with `0` if you may change the input, or with a separate `visited` grid.

**Complexity**

- Time: `O(m · n)` – every cell is pushed at most once.
- Space: `O(m · n)` in the worst case for the stack (or the recursion – a 200 × 200 island is too deep for plain recursion in some languages).

## Common mistakes

- Marking cells when popping instead of when pushing – the same cell is pushed several times and counted twice.
- Counting diagonal neighbours.
