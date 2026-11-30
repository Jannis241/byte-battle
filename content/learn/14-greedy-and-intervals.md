---
title: Greedy and Intervals
topic: greedy
summary: Take the locally best step when you can prove it never hurts – especially after sorting intervals.
problems: hop-to-end, fewest-hops, fuel-loop, card-runs, merge-triplets, label-parts, star-brackets, meeting-check, merge-intervals, insert-interval, fewest-cancellations, room-bookings, interval-queries, widest-reservoir
---
A greedy algorithm makes the choice that looks best right now and never revisits it. It is fast and short – but only correct when you can argue that the greedy choice is part of *some* optimal solution.

## Proving a greedy choice

The usual argument is an **exchange**: take any optimal solution that does not use the greedy choice and show you can swap it in without making things worse. If you cannot find such an argument, try a small counterexample – greedy coin change, for instance, fails for coins `[1, 3, 4]` and amount 6.

Before coding a greedy idea, ask: *what exactly am I never revisiting, and why is that safe?* The problems below show the most common answers.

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

For the **fewest** jumps (Fewest Hops), notice that the indices reachable with `k` jumps form one contiguous block. That is BFS where each level is described by two numbers – the end of the current block and the farthest index it reaches – so no queue is needed.

## Forced choices

Sometimes one decision has no alternative. In Card Runs, the smallest card cannot sit in the middle of a run, so it **must** start one – and that run is completely determined. Look for the element with the fewest options (the smallest, the first, the one with the earliest deadline) and let it decide.

## Ruling out many candidates at once

A failed attempt can carry more information than "this one failed". In Fuel Loop, a start that runs dry at station `b` rules out every station before `b` as well, because each of them was reached with a non-negative tank. One pass with restarts replaces trying every start.

## Filter, then take everything

When an operation can only make values grow (a maximum, a union), elements that overshoot are useless and every other element is harmless. Merge Triplets keeps all triplets that stay within the target and checks whether together they reach it – there is no trade-off to optimize.

## Tracking a range of possibilities

If a choice is open (a joker that can be `(`, `)` or nothing), you do not have to pick it now. Track the **range** of values that are still possible: in Brackets with Jokers the possible numbers of open brackets always form a range `lo..hi`, so two counters replace a set of states. This is a greedy-flavoured shortcut for a DP whose states happen to be contiguous.

## Intervals: sort first

Almost every interval problem starts by sorting:

- **Any overlap at all?** Sort by start and compare neighbours (Meeting Check).
- **Merging overlaps:** sort by start; extend the current interval while the next one starts before it ends (Merge Intervals). Label Parts is the same idea: each letter spans `[first, last]`, and the parts are the merged blocks.
- **Inserting into sorted, disjoint intervals:** three phases – copy the intervals that end before the new one, merge everything that overlaps it, copy the rest. No sorting needed: `O(n)` (Insert Interval).
- **Most non-overlapping intervals:** sort by **end** and always keep the one that ends first – it leaves the most room for the rest (Fewest Cancellations). Sorting by start fails: one long early interval blocks many short ones.
- **Rooms or resources needed at once:** sort by start and keep the end times of running intervals in a min-heap – or sort all starts and ends and sweep with a counter (Room Bookings).

Agree on what "touching" means: does `[1, 3]` overlap `[3, 5]`? The problem statement decides.

## Offline queries

When many queries ask about the same set of intervals, the order of the queries is yours to choose. Sort the queries, sweep from left to right, add intervals as the sweep reaches their start and drop them lazily from a heap once they have ended (Smallest Covering Interval). Remember each query's original index so the answers can be written back in the given order.

## Complexity

Usually dominated by sorting: **O(n log n)**; the greedy pass itself is O(n).
