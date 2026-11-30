## Intuition

A recursive search ("take a word that matches the beginning, then split the rest") tries the same **rest** over and over: in `"aaaa…ab"` with words `a`, `aa`, `aaa`, the suffix starting at position 10 is reached in hundreds of ways, and every time the search fails again. The state that matters is only *where the rest begins* – so remember the answer per position. That is dynamic programming over prefixes.

## Approach 1: Recursion

`can(i)`: for every word `w` with `s.startswith(w, i)`, return `true` if `can(i + len(w))`.

**Complexity**

- Time: exponential in the worst case.
- Space: `O(n)` recursion.

## Approach 2: DP over prefixes

```
ok = [True] + [False] * n             # ok[i]: s[:i] can be split
for i in range(1, n + 1):
    for j in range(max(0, i - longest), i):
        if ok[j] and s[j:i] in word_set:
            ok[i] = True; break
return ok[n]
```

Memoizing the recursion (`can(i)` cached) is the same algorithm written top-down.

**Complexity**

- Time: `O(n · L²)` – `n` end positions, `L` start positions each, and hashing a substring of length up to `L`.
- Space: `O(n + total letters)`

## Common mistakes

- Greedily taking the longest (or shortest) matching word – `"aaaa"` with `aa`/`aaa` needs `aa + aa`.
- Forgetting that words can be reused.
