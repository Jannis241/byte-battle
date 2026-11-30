## Intuition

Two facts turn this into a known problem:

1. **The values stay small.** A number with `d` digits maps to at most `81 · d`. For `n < 2³¹` (10 digits) that is at most 810, and from then on every value is below 1000 – so it maps below `3 · 81 = 243`.
2. Therefore the sequence must **repeat** a value at some point, and from there it cycles. The question is only whether the cycle is the one-element cycle `1 → 1`.

"Follow a function until it repeats" is exactly a linked list with a possible cycle: each number "points" to the next one. Floyd's tortoise and hare finds the cycle with `O(1)` memory.

## Approach 1: Remember what you have seen

```
seen = set()
while n != 1 and n not in seen:
    seen.add(n)
    n = next_value(n)
return n == 1
```

**Complexity**

- Time: `O(log n)` – a few digits per step, and only a bounded number of steps once the values are small.
- Space: `O(1)` in practice (fewer than 243 small values), formally `O(number of steps)`.

## Approach 2: Floyd's cycle detection

```
slow, fast = n, next_value(n)
while fast != 1 and slow != fast:
    slow = next_value(slow)
    fast = next_value(next_value(fast))
return fast == 1
```

**Complexity**

- Time: `O(log n)`
- Space: `O(1)`

## Common mistakes

- Looping until the value is 1 without any cycle check – unhappy numbers never stop.
- Forgetting that the digit-square sum of a large number is small; there is no need for big integers.
