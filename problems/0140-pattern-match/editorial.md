## Intuition

A `*` never stands alone – it modifies the element before it, so read `x*` as **one unit** that can match zero or more `x`s. For such a unit there are only two choices at each step:

- it matches **nothing** – skip the unit in the pattern;
- it matches **one more letter** – consume a letter of `s` (if it fits `x`) and keep the unit for further letters.

Plain recursion over these choices explores the same `(position in s, position in p)` pairs again and again (think of `a*a*a*a*…b` against `aaaa…`). The pair is the whole state, so a table of size `(n + 1) × (m + 1)` suffices.

## Approach 1: Recursion

`go(i, j)`: does `s[i:]` match `p[j:]`? Handle `x*` units with the two choices above, other characters by comparing one letter.

**Complexity**

- Time: exponential in the worst case.
- Space: `O(n + m)` for the recursion.

## Approach 2: Table over prefixes

`match[i][j]` = does `s[:i]` match `p[:j]`?

```
fits(c, x) = x == '.' or x == c
match[0][0] = True
match[0][j] = p[j-1] == '*' and match[0][j-2]           # x*y*z* can match ""
for i in 1..n, j in 1..m:
    if p[j-1] == '*':
        match[i][j] = match[i][j-2] \                   # the unit matches nothing
            or (fits(s[i-1], p[j-2]) and match[i-1][j])  # or one more letter
    else:
        match[i][j] = fits(s[i-1], p[j-1]) and match[i-1][j-1]
```

In words, for `p[j−1] == '*'`: either the unit `p[j−2]*` matches nothing (`match[i][j−2]`), or `s[i−1]` fits `p[j−2]` and the unit already matched `s[:i−1]` (`match[i−1][j]`).

**Complexity**

- Time: `O(n · m)`
- Space: `O(n · m)` (two rows suffice).

## Common mistakes

- Treating `*` as "any string" like in shell wildcards – here it repeats only the element before it.
- Forgetting that `x*` can match the empty string, which matters for `match[0][j]`.
