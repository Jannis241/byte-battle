## Intuition

Overlaps between arbitrary pairs are hard to find, but after **sorting by start** they become local: if meeting `i` overlaps any later meeting, it overlaps the very next one (which starts the earliest among the later ones). So one sort plus one pass over neighbours answers the question. "Sort first, then only neighbours matter" is the most common first step for interval problems.

## Approach 1: Every pair

Check all `n(n − 1)/2` pairs: `a` and `b` overlap if `a.start < b.end` and `b.start < a.end`.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Sort and compare neighbours

```
meetings.sort()
return all(meetings[i - 1][1] <= meetings[i][0] for i in range(1, len(meetings)))
```

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)` for the sort (or `O(1)` in place).

## Common mistakes

- Treating touching meetings (`[1, 5]` and `[5, 8]`) as overlapping.
- Forgetting the empty list – nothing to attend is always possible.
