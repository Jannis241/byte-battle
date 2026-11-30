## Intuition

At each step, the next letter of `mixed` must come either from `a` or from `b`. When only one of them matches, there is no choice. When **both** match, we cannot know which one is right – the decision may only pay off much later.

The state of the process is fully described by how many letters of each string have been used: `(i, j)`. The next letter to explain is then `mixed[i + j]`. So define `ok[i][j]` = "the first `i` letters of `a` and the first `j` letters of `b` can form the first `i + j` letters of `mixed`". There are only `(n + 1)(m + 1)` states, however many ways lead to them.

## Approach 1: Plain recursion

Try both options whenever both letters match.

**Complexity**

- Time: exponential – `a = "aaa…"`, `b = "aaa…"` gives two choices at every step.
- Space: `O(n + m)` for the recursion.

## Approach 2: Table over (i, j)

```
if len(a) + len(b) != len(mixed):
    return False
ok = [True] + [False] * len(b)          # row i = 0
for j in 1..len(b):
    ok[j] = ok[j - 1] and b[j - 1] == mixed[j - 1]
for i in 1..len(a):
    ok[0] = ok[0] and a[i - 1] == mixed[i - 1]
    for j in 1..len(b):
        ok[j] = (ok[j] and a[i - 1] == mixed[i + j - 1]) or \
                (ok[j - 1] and b[j - 1] == mixed[i + j - 1])
return ok[len(b)]
```

`ok[j]` still holds row `i − 1` (the "last letter from `a`" case) before it is overwritten; `ok[j − 1]` already holds row `i` (the "last letter from `b`" case).

**Complexity**

- Time: `O(n · m)`
- Space: `O(m)`

## Common mistakes

- A greedy two-pointer merge: it picks the wrong string when both letters match.
- Forgetting the length check – then extra letters at the end of `mixed` go unnoticed.
