## Intuition

Each pair of **neighbouring** words reveals at most one fact about the alphabet. Scan both words; at the first position where they differ, say `a` vs. `b`, we learn `a < b` – and nothing about the rest of the words, because the comparison has already been decided. If one word is a prefix of the other, there is no fact, but the longer word must come second; otherwise the list is invalid.

Comparing only neighbours is enough: the dictionary order is transitive, so if every neighbouring pair is in order, the whole list is.

The facts form a directed graph on letters, with an edge `a → b` for `a < b`. An alphabet consistent with all facts is exactly a **topological order** of that graph. If the graph has a cycle (`z < x < z`), no order exists.

## Approach 1: Try every alphabet

Try all orders of the letters that appear and check whether the list is sorted in that order.

**Complexity**

- Time: `O(L! · C)` for `L` distinct letters and `C` characters.
- Space: `O(L)`

## Approach 2: Facts from neighbours + Kahn's algorithm

```
letters = set of all characters in words
edges = {c: set() for c in letters}
for first, second in pairs of neighbouring words:
    for a, b in zip(first, second):
        if a != b:
            edges[a].add(b)        # a comes before b
            break
    else:
        if len(first) > len(second):
            return ""              # a word before its own prefix
indegree = count incoming edges per letter
queue = letters with indegree 0
repeatedly take a letter from the queue, append it to the result
    and lower the indegree of its successors
return result if it contains all letters else ""   # leftover letters lie on a cycle
```

**Complexity**

- Time: `O(C)` to read the words, plus `O(26²)` for the graph.
- Space: `O(26²)` – constant.

## Common mistakes

- Comparing letters after the first difference: `"ab" < "ba"` says nothing about `b` and `a` at position 1.
- Missing the prefix case `["abc", "ab"]`, which is invalid in every alphabet.
- Forgetting letters that appear in the words but in no fact – they still belong in the answer.
