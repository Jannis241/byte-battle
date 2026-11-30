## Intuition

Look at how a decoding **ends**: the last letter comes from the last digit (any digit except `0`) or from the last two digits (a number from `10` to `26`). Everything before it is a decoding of a shorter prefix. So the count for a prefix is the sum of the counts of the two shorter prefixes that can precede the last letter – the same shape as Stair Costs, with conditions on the steps.

## Approach 1: Recursion

`count(i)` = decodings of `s[i:]`: try a one-digit code and a two-digit code at position `i`, recurse on the rest.

**Complexity**

- Time: `O(2ⁿ)` – `"111…1"` has a Fibonacci number of decodings, and the recursion visits each one.
- Space: `O(n)`

## Approach 2: DP over prefixes

```
prev2, prev1 = 1, 1 if s[0] != '0' else 0      # ways[i − 2], ways[i − 1]
for i in range(2, n + 1):
    cur = 0
    if s[i - 1] != '0':           cur += prev1     # last code has one digit
    if 10 <= int(s[i-2:i]) <= 26: cur += prev2     # last code has two digits
    prev2, prev1 = prev1, cur
return prev1
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Treating `"0"` as a one-digit code, or `"05"` as a two-digit code.
- Forgetting `ways[0] = 1`: the empty prefix has exactly one decoding (the empty one), which is what makes `"12"` count `"L"`.
