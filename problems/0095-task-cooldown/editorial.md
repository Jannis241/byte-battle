## Intuition

The kind with the **most** remaining tasks is the bottleneck: if it falls behind, its tasks pile up at the end, separated by idle time. So a greedy schedule always runs the available kind with the most tasks left – a job for a **max-heap**, with a queue holding the kinds that are still cooling down. Looking closer at that schedule also gives a direct formula.

## Approach 1: Simulate every time unit

At each time unit, scan all 26 kinds, run the one with the most remaining tasks whose cooldown has passed, or stay idle.

**Complexity**

- Time: `O(T · 26)` where `T` is the answer (up to about `100 · 10⁴`).
- Space: `O(1)`

## Approach 2: Max-heap and cooldown queue

1. Push the count of every kind into a max-heap.
2. Each time unit: pop the largest count, run one task, and if tasks of that kind remain put `(count − 1, time + n)` into a queue.
3. When the front of the queue reaches its time, push its count back into the heap.
4. If the heap is empty but the queue is not, jump straight to the queue's next time (idle units).

**Complexity**

- Time: `O(m log 26) = O(m)` for `m` tasks.
- Space: `O(26)`

## Approach 3: Counting formula

Let `c` be the largest count and `w` the number of kinds with that count. Lay the schedule out in rows of length `n + 1`: the most frequent kinds need `c − 1` full rows and a last row with `w` tasks, so at least `(c − 1)(n + 1) + w` units. Other kinds fit into the gaps; if there are more tasks than gaps, no idle time is needed at all and the answer is the number of tasks:

`answer = max(m, (c − 1)(n + 1) + w)`

**Complexity**

- Time: `O(m)`
- Space: `O(1)`

## Common mistakes

- Off-by-one in the cooldown: with `n = 2`, a task at time 1 may run again at time 4.
- Forgetting that the answer can never be smaller than the number of tasks.
