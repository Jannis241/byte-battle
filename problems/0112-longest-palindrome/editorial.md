## Intuition

A palindrome mirrors around its **centre**. If `s[i..j]` is a palindrome, so is `s[i+1..j−1]` – palindromes grow outwards from a centre one character on each side at a time. This gives two views of the same idea: *expand around centres*, or a DP table `pal[i][j] = s[i] == s[j] and pal[i+1][j−1]`.

## Approach 1: Check every substring

For each of the `n²/2` substrings, check with two pointers whether it is a palindrome.

**Complexity**

- Time: `O(n³)`
- Space: `O(1)`

## Approach 2: DP table

Fill `pal[i][j]` for increasing lengths; record the leftmost longest `true` entry.

**Complexity**

- Time: `O(n²)`
- Space: `O(n²)`

## Approach 3: Expand around centres

For every centre – each index (odd length) and each gap between neighbours (even length) – expand while `s[left] == s[right]`. Keep the longest; with centres visited left to right and a strict `>` comparison, ties keep the leftmost start.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

(Manacher's algorithm solves it in `O(n)`, but it is rarely expected.)

## Common mistakes

- Forgetting even-length palindromes like `"bb"`.
- Off-by-one when extracting the result after the expansion stopped: the palindrome is `s[left + 1 .. right − 1]`.
