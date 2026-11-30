## Intuition

Minimizing cancellations is maximizing the meetings you **keep** – the classic *activity selection* problem. The greedy rule is: always keep the meeting that **ends first**. Why is that safe? Take any optimal schedule; its first meeting ends no earlier than the earliest-ending meeting overall, so swapping it for that one keeps the schedule valid and just as large. Repeating this *exchange argument* shows the greedy schedule is optimal.

## Approach 1: Dynamic programming

Sort by start. `keep[i]` = the most meetings that can be kept among those starting at or after meeting `i`, with meeting `i` kept: `1 + max(keep[j])` over all `j` that start at or after meeting `i`'s end.

**Complexity**

- Time: `O(n²)` (or `O(n log n)` with binary search and suffix maxima).
- Space: `O(n)`

## Approach 2: Greedy by end time

```
meetings.sort(key=lambda m: m[1])
kept, free_at = 0, -inf
for start, end in meetings:
    if start >= free_at:
        kept += 1
        free_at = end
return len(meetings) - kept
```

**Complexity**

- Time: `O(n log n)` for sorting.
- Space: `O(n)` (or `O(1)` with an in-place sort).

## Common mistakes

- Sorting by start and keeping greedily – one long early meeting can block many short ones.
- Treating meetings that touch at an end as overlapping.
