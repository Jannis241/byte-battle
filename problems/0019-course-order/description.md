There are `n` courses labelled `0` to `n - 1`. Each entry `prerequisites[i] = [course, before]` means that course `before` must be completed before `course`.

Return an order in which all `n` courses can be taken, each exactly once. If several orders are possible, **any of them** is accepted. If no order exists, return an empty array.

**Constraints:**

- `1 <= n <= 10⁴`
- `0 <= prerequisites.length <= 5 · 10⁴`
- `prerequisites[i].length == 2`
- `0 <= course, before < n` and `course != before`
- No pair `[course, before]` appears twice.
