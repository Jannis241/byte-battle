A network started as a **tree** with `n` nodes labelled `1` to `n`, and then **one more link** between two different nodes was added. `edges[i] = [a, b]` (with `a < b`) lists the `n` links in some order.

Return a link whose removal turns the network back into a tree. If several links qualify, return the one that occurs **last** in `edges`.

**Constraints:**

- `3 <= n == edges.length <= 10⁴`
- `1 <= a < b <= n`, no link appears twice
- the links form a connected network
