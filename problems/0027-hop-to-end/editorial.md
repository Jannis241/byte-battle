## Approach 1: Mark reachable indices

Mark index 0 as reachable. Going from left to right, for every reachable index `i` mark `i + 1 … i + hops[i]` as reachable. The answer is whether the last index gets marked.

**Complexity**

- Time: `O(n · h)` where `h` is the largest hop – up to 10¹⁰ steps when hops are long.
- Space: `O(n)`

## Approach 2: Greedy frontier

The set of reachable indices is always a prefix `0 … reach`: if you can reach index `j`, you can also stop at every index before it, because every hop on the way could have been shorter.

So one number is enough – the farthest reachable index `reach`:

1. start with `reach = 0`;
2. for each `i` from left to right: if `i > reach`, index `i` (and everything after it) is unreachable – return `false`;
3. otherwise `reach = max(reach, i + hops[i])`;
4. once `reach >= n − 1`, the last index is reachable.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`
