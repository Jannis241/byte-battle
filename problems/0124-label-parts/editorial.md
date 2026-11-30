## Intuition

Look at a single letter: its first and last occurrence must end up in the same part, so the letter "spans" an interval of positions. The first part starts at position 0 and must reach at least the last occurrence of `s[0]`. Every letter inside that range drags the end further out to its own last occurrence. As soon as the scan arrives at the current end without being dragged further, nothing in the part occurs later – and cutting as early as possible is what produces the **most** parts.

This is the merge-intervals idea in disguise: each letter is an interval `[first, last]`, overlapping intervals merge, and the parts are the merged blocks.

## Approach 1: Check every cut

A cut after position `i` is allowed when no letter appears on both sides. Make every allowed cut, checking each one with sets of the two sides.

**Complexity**

- Time: `O(n²)` – each check builds sets of both sides.
- Space: `O(n)`

## Approach 2: Last occurrences and one scan

```
last = {ch: i for i, ch in enumerate(s)}
parts, start, end = [], 0, 0
for i, ch in enumerate(s):
    end = max(end, last[ch])
    if i == end:                 # nothing in s[start..i] occurs later
        parts.append(i - start + 1)
        start = i + 1
return parts
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)` – the table has 26 entries.

## Common mistakes

- Cutting when a letter is seen for the last time instead of when the scan reaches the **maximum** last position of the whole part.
- Using first occurrences: the end of a part depends only on last occurrences.
