## Intuition

For a fixed window, the cheapest way to make it uniform is to keep its **most frequent** letter and replace everything else: that costs `length − maxCount` replacements. So a window is good when `length − maxCount <= k`. Good windows can be found with a sliding window that only ever moves forward.

## Approach 1: Every window

Check every substring, count its letters and test the condition.

**Complexity**

- Time: `O(n²)` with incremental counting (`O(n³)` naively).
- Space: `O(1)`

## Approach 2: Sliding window

Keep `count[26]` for the window `s[left..right]` and `maxCount`, the largest count seen in any window so far. For each `right`:

1. add `s[right]`, update `maxCount`;
2. if `(right − left + 1) − maxCount > k`, move `left` one step (and decrease the count of the letter leaving).

The window length never decreases, and it only grows when a strictly better window exists, so the final window length is the answer.

Why is it fine that `maxCount` is never decreased when the left end moves? A stale, too-large `maxCount` only allows the window to keep its current length – never to grow. Growing requires a new, real maximum, which is counted correctly.

**Complexity**

- Time: `O(n)`
- Space: `O(1)` – 26 counters.

## Common mistakes

- Recomputing the maximum over 26 letters on every step is fine (`O(26n)`), but shrinking the window with a `while` loop and then also trusting the stale `maxCount` mixes two different strategies.
- Forgetting that `k` may be as large as the whole string.
