There are `n` courses labelled `0` to `n - 1`. Each entry `prerequisites[i] = [course, before]` means that course `before` must be completed before `course`.

Return `true` if it is possible to complete **all** courses.

**Constraints:**

- `1 <= n <= 10⁴`
- `0 <= prerequisites.length <= 5 · 10⁴`
- `0 <= course, before < n` and `course != before`
- no pair appears twice
