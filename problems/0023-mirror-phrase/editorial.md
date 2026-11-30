## Intuition

A palindrome check compares the first and last character, then moves inward. Two pointers do exactly that on the original string: skip characters that are not letters or digits, compare the rest case-insensitively, and stop when the pointers meet – no cleaned copy is needed.

## Approach 1: Clean, then compare with the reverse

Build a new string from the letters and digits of `s`, lowercased, and check whether it equals its own reverse.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the cleaned copy.

## Approach 2: Two pointers

Compare from both ends at once without building anything:

1. start with `left = 0` and `right = n - 1`;
2. move `left` forward and `right` backward past characters that are not letters or digits;
3. if the lowercased characters differ, the answer is `false`; otherwise step both inwards;
4. when the pointers meet, every pair matched.

Be careful that the skipping loops also stop at `left < right` – a string such as `" ?! "` has no letters at all and must not run out of bounds.

In C, pass characters to `isalnum` and `tolower` as `unsigned char`; plain `char` may be negative.

**Complexity**

- Time: `O(n)` – every character is visited at most once.
- Space: `O(1)`

## Common mistakes

- Comparing without normalising case.
- Treating digits as removable – only characters that are neither letters nor digits are ignored.
- Letting the skipping loops run past each other on strings without any letters.
