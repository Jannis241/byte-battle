## Intuition

This is the sequel to *Hop to the End*: now we want the fewest hops, not just whether the end is reachable. "Fewest steps" usually means BFS – and here BFS has a special shape. The indices reachable with **at most k hops** always form a contiguous block `0..end_k`, because from any index you may also hop shorter. So BFS level `k + 1` is just the block from `end_k + 1` to the farthest index that level `k` can reach. No queue is needed: two numbers describe each level.

## Approach 1: Dynamic programming

`best[i]` = the fewest hops to reach index `i`. Start with `best[0] = 0` and, for every index, relax all indices it can hop to.

**Complexity**

- Time: `O(n · max(hops))`, i.e. `O(n²)` with long hops.
- Space: `O(n)`

## Approach 2: Greedy BFS levels

```
hops_used, end, farthest = 0, 0, 0
for i in range(len(hops) - 1):          # the last index needs no hop from it
    farthest = max(farthest, i + hops[i])
    if i == end:                        # the current level is exhausted
        hops_used += 1
        end = farthest
return hops_used
```

While walking through level `k` (indices up to `end`), `farthest` collects how far level `k + 1` reaches. Reaching `end` means every index of the level was considered, so one more hop is unavoidable – and it should go as far as possible.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Looping over the last index too: if `end` lands exactly on the last index, the loop would count one hop too many.
- Greedily hopping to the farthest index from the current position. The best next position is the one that reaches farthest *after* the hop, not the farthest one itself.
