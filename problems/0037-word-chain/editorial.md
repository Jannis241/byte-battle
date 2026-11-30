## Intuition

Every word is a node; two words are connected if they differ in exactly one position. A chain is a path in this graph, and the shortest chain is a **shortest path**. All edges count the same, so breadth-first search from `start` finds it: the first time BFS reaches `goal`, the number of words on the way is minimal.

## Approach 1: Build the graph from all pairs, then BFS

Compare every pair of words and connect those that differ in exactly one position, then run BFS from `start`.

**Complexity**

- Time: `O(N² · L)` for `N` words of length `L` – 2.5 · 10⁸ character comparisons for 5000 words.
- Space: `O(N)`

## Approach 2: BFS with wildcard patterns

Replace one position of a word by `*`: `cold` gives the patterns `*old`, `c*ld`, `co*d` and `col*`. Two words are neighbours exactly when they share a pattern.

1. Build a map from each pattern to the words that have it (`L` patterns per word).
2. Run BFS from `start`. For the current word, look at its `L` patterns; every word in those buckets that has not been visited is a neighbour. Mark it visited when you enqueue it.
3. After a bucket has been used once, empty it – every word in it has been reached, and looking at it again would only repeat work.

If the queue runs empty before `goal` is reached, return `0`.

**Complexity**

- Time: `O(N · L²)` – `N · L` patterns, each of length `L`.
- Space: `O(N · L²)` for the map.

## Common mistakes

- Counting steps instead of words – the answer is the number of words in the chain, including `start` and `goal`.
- Forgetting that `goal` must be in the list; otherwise there is no chain.
- Marking words as visited when they are dequeued instead of when they are enqueued, which adds them many times.
