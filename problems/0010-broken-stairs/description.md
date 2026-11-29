A staircase has steps numbered `0` to `n`, where `n = broken.length - 1`. You start on step `0` and want to reach step `n`. Each move climbs either **1** or **2** steps.

Some steps are broken: if `broken[i]` is `true`, you must never stand on step `i`. Steps `0` and `n` are never broken.

Return the number of different move sequences that reach step `n`. Because the number can be huge, return it **modulo `1 000 000 007`**.

**Constraints:**

- `2 <= broken.length <= 10⁵`
- `broken[0] == false` and `broken[broken.length - 1] == false`
