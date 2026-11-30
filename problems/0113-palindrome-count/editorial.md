## Intuition

This is the counting version of Longest Palindrome Inside. Expanding from a centre visits **every** palindrome with that centre, from the shortest to the longest, and stops at the first mismatch. So the number of successful expansion steps over all `2n − 1` centres is exactly the number of palindromic substrings – no palindrome is missed, none is counted twice.

## Approach 1: Check every substring

Two pointers on each of the `n(n + 1)/2` substrings.

**Complexity**

- Time: `O(n³)`
- Space: `O(1)`

## Approach 2: DP table

`pal[i][j] = s[i] == s[j] and (j − i < 2 or pal[i + 1][j − 1])`; count the `true` entries.

**Complexity**

- Time: `O(n²)`
- Space: `O(n²)`

## Approach 3: Expand around centres

```
count = 0
for centre in range(2 * n - 1):
    left, right = centre // 2, (centre + 1) // 2
    while left >= 0 and right < n and s[left] == s[right]:
        count += 1
        left -= 1; right += 1
```

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Common mistakes

- Counting distinct palindromes instead of positions.
- Skipping the even centres (gaps between characters).
