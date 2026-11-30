## Approach 1: Extend from every start

For each start position, extend the run to the right with a set of seen characters and stop at the first repeat. A run can never be longer than the 95 different printable characters, so each start does at most 96 steps.

**Complexity**

- Time: `O(n · σ)` with σ = 95 – correct, but it re-reads the same characters for every start.
- Space: `O(σ)`

## Approach 2: Sliding window with last positions

Keep a window `s[left..right]` without repeats and an array `last` with the most recent index of every character (or `-1`).

For each `right` from left to right:

1. if `last[s[right]] >= left`, the character already occurs inside the window – move `left` to `last[s[right]] + 1`, just past the earlier occurrence;
2. store `last[s[right]] = right`;
3. the window `left..right` is valid; update the answer with `right - left + 1`.

`left` only ever moves forward, so it never jumps back over a character that was already dropped. The check `>= left` matters: a character seen long ago, before the window, must not move `left` backwards.

**Complexity**

- Time: `O(n)`
- Space: `O(σ)` for `last`.
