## Approach 1: Spread labels until nothing changes

Give every computer its own label. Repeatedly go through all links and give both ends the smaller of their two labels, until a full pass changes nothing. In the end every group carries one label; count the distinct labels.

**Complexity**

- Time: `O(n · m)` – on a long chain a label moves only a few steps per pass.
- Space: `O(n)`

## Approach 2: Graph search

Build an adjacency list. Then, for every computer that has not been visited yet, start a BFS (or an iterative DFS) that marks its whole group – and count the starts.

**Complexity**

- Time: `O(n + m)`
- Space: `O(n + m)`

## Approach 3: Union-Find

Start with `n` groups. For every link `[a, b]`, find the representatives of `a` and `b`; if they differ, merge the groups and reduce the count by one. Links inside a group (and repeated links) change nothing.

With path compression and union by size every operation is practically constant.

**Complexity**

- Time: `O((n + m) · α(n))`
- Space: `O(n)`
