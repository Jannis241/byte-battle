## Intuition

A run without repeats stays valid when you shrink it from the left, so a **sliding window** works: extend it to the right one character at a time, and when the new character already occurs inside the window, move the left edge just past that earlier occurrence. Remembering the last position of each character lets the left edge jump there directly.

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

## Common mistakes

- Moving the left edge **backwards** to an occurrence that lies before the current window – take `max(left, last[ch] + 1)` or check that the occurrence is inside the window.
- Updating the best length before fixing the window.
- Assuming only lowercase letters – use a map or a 128/256-entry table for general characters.
