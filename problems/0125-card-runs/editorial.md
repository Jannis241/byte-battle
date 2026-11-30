## Intuition

Searching over all possible groupings is hopeless – but one card is never in doubt: the **smallest** card. No smaller value exists, so it cannot be the middle or the end of a run; it must **start** one. That run is completely determined: `x, x+1, …, x+runLength-1`. Remove it and the same argument applies to the new smallest card.

Doing this card by card is slow. Counting makes it fast: if the smallest value `x` appears `c` times, all `c` copies start runs, so each of the next `runLength - 1` values needs at least `c` copies.

## Approach 1: Remove runs one at a time

Repeatedly find the smallest card and remove `x, x+1, …` from the hand; fail as soon as one is missing.

**Complexity**

- Time: `O(n²)` – each removal searches the remaining hand.
- Space: `O(n)`

## Approach 2: Counts in sorted order

```
if len(hand) % runLength:
    return False
count = Counter(hand)
for x in sorted(count):
    c = count[x]
    if c:                                   # c runs must start at x
        for v in range(x, x + runLength):
            if count[v] < c:
                return False
            count[v] -= c
return True
```

Each time the inner loop runs, it removes at least `runLength` cards, so all inner loops together do at most `n` steps.

**Complexity**

- Time: `O(n log n)` for sorting the distinct values.
- Space: `O(n)`

## Common mistakes

- Starting runs at arbitrary cards: only the smallest remaining value is forced.
- Forgetting the divisibility check, or subtracting 1 instead of `c` and running into quadratic time with many duplicates.
