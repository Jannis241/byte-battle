---
title: Greedy and Intervals
topic: greedy
summary: Take the locally best step when you can prove it never hurts – especially after sorting intervals.
problems: hop-to-end, merge-intervals, room-bookings, widest-reservoir
---
A greedy algorithm makes the choice that looks best right now and never revisits it. It is fast and short – but only correct when you can argue that the greedy choice is part of *some* optimal solution.

## Proving a greedy choice

The usual argument is an **exchange**: take any optimal solution that does not use the greedy choice and show you can swap it in without making things worse. If you cannot find such an argument, try a small counterexample – greedy coin change, for instance, fails for coins `[1, 3, 4]` and amount 6.

## Reachability

For "can I jump to the end?" keep the farthest index reachable so far. Every index up to it is reachable, and from each of them you can extend the frontier:

```python
reach = 0
for i, jump in enumerate(jumps):
    if i > reach:
        return False
    reach = max(reach, i + jump)
return True
```

## Intervals: sort first

Almost every interval problem starts by sorting:

- **Merging overlaps:** sort by start; extend the current interval while the next one starts before it ends.
- **Rooms or resources needed at once:** sort by start and keep the end times of running intervals in a min-heap – or sort all starts and ends and sweep with a counter.
- **Most non-overlapping intervals:** sort by end and always keep the one that ends first.

Agree on what "touching" means: does `[1, 3]` overlap `[3, 5]`? The problem statement decides.

## Complexity

Usually dominated by sorting: **O(n log n)**; the greedy pass itself is O(n).
