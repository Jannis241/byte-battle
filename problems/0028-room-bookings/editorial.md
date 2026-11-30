## Intuition

Rooms are needed exactly as long as meetings overlap. If at some moment `k` meetings are running, you need at least `k` rooms – and `k` rooms at the busiest moment are always enough, because when a meeting starts, fewer than `k` other meetings are running and one of the `k` rooms is free.

So the task is: find the largest number of meetings that run at the same time.

## Approach 1: Count at every start

The busiest moment is always the start of some meeting. For every start time `s`, count the meetings with `start <= s < end`.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Sort starts and ends, then sweep

Put all start times into one sorted array and all end times into another. Sweep through time with two pointers and a counter of running meetings:

- if the next start is **before** the next end, a meeting begins: `running += 1`;
- otherwise (the next end is earlier **or equal**) a meeting ends: `running -= 1`.

Handling an end before a start at the same time implements the rule that a room becomes free exactly at the end time. The answer is the largest value `running` reaches.

**Complexity**

- Time: `O(n log n)` for sorting.
- Space: `O(n)`

## Approach 3: Min-heap of end times

Sort the meetings by start. Keep a min-heap of the end times of rooms in use. For each meeting, pop every end time `<= start` (those rooms are free), then push the meeting's end. The heap's largest size is the answer. Same complexity, and it tells you which room each meeting uses.

## Common mistakes

- Treating a meeting that starts exactly when another ends as overlapping – the room is free again at `end`.
- Processing a start before an end at the same time in the sweep: at the same moment, free the room first, then occupy it.
- Counting overlapping pairs instead of the largest number of meetings running at once.
