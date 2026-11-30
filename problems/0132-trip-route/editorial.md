## Intuition

Airports are nodes, tickets are directed edges, and a route that uses every ticket exactly once is an **Euler path**. The natural greedy idea – always fly to the alphabetically smallest destination – can walk into a dead end too early (Example 1: `LIS` comes before `OSL`, but from `LIS` there is no way back).

The key observation: when the greedy walk gets stuck, it is stuck at an airport where **the route must end**, because a dead end can only be the last stop. So instead of undoing the walk, put that airport at the **end** of the answer, step back one airport and continue the walk from there with its remaining tickets. Loops that were skipped are spliced in before the dead end automatically. This is **Hierholzer's algorithm**, and it never backtracks.

## Approach 1: Backtracking

Sort the tickets, try destinations in alphabetical order with DFS and undo a choice when it leads to a dead end before all tickets are used. The first complete route found is the smallest.

**Complexity**

- Time: exponential in the worst case.
- Space: `O(m)`

## Approach 2: Hierholzer's algorithm

```
out = {airport: destinations sorted in DESCENDING order}   # pop() gives the smallest
stack, route = ["HUB"], []
while stack:
    airport = stack[-1]
    if out[airport]:
        stack.append(out[airport].pop())   # keep walking
    else:
        route.append(stack.pop())          # dead end: belongs at the end
return route[::-1]
```

Every ticket is pushed and popped once.

**Complexity**

- Time: `O(m log m)` for sorting `m` tickets.
- Space: `O(m)`

## Common mistakes

- Adding airports to the answer when they are **first visited**: that produces the dead-end route from Example 1. Airports join the route only when they have no tickets left.
- Forgetting duplicate tickets – the same flight may have to be taken twice.
