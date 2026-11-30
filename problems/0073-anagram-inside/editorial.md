## Intuition

This combines two earlier ideas: "same letters in any order" means **equal letter counts** (Letter Shuffle), and "a substring of fixed length" means a **sliding window** of size `m = pattern.length`. Moving the window by one changes only two counts – so updating is cheap.

## Approach 1: Check every window from scratch

For every start position, take the substring of length `m`, sort it (or count it) and compare with the sorted pattern.

**Complexity**

- Time: `O(n · m log m)` (or `O(n · m)` with counting).
- Space: `O(m)`

## Approach 2: Sliding window of counts

1. Count the letters of `pattern` and of the first window of `text`.
2. Keep `matches` – how many of the 26 letters currently have equal counts.
3. Slide: add `text[right]`, remove `text[right − m]`; for each of the two letters, adjust `matches` (it may go up or down).
4. Whenever `matches == 26`, the window is a rearrangement.

Comparing the two 26-element arrays at every step instead of tracking `matches` is also linear (`O(26 · n)`).

**Complexity**

- Time: `O(n)`
- Space: `O(1)` – two arrays of 26 counters.

## Common mistakes

- Forgetting the case `pattern.length > text.length` (no window at all).
- Updating `matches` only when a count becomes equal, but not when an equal count becomes unequal.
