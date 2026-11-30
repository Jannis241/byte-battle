A CPU must run `tasks`, where each letter is one task of that kind. Every task takes one time unit. In each time unit the CPU runs one task or stays **idle**. Tasks can run in any order, but between two tasks of the **same** kind there must be at least `n` other time units (tasks or idle).

Return the smallest number of time units needed to run all tasks.

**Constraints:**

- `1 <= tasks.length <= 10⁴`
- `tasks[i]` is an uppercase English letter
- `0 <= n <= 100`
