## Intuition

Look at how a processor adds two bits: the **sum bit** is `x XOR y`, and a **carry** goes to the next position when both bits are 1, i.e. `x AND y`. For whole numbers this works on all positions at once:

- `a ^ b` – the sum of every position, ignoring carries;
- `(a & b) << 1` – all the carries, already moved one position to the left where they must be added.

So `a + b == (a ^ b) + ((a & b) << 1)`. The second number is again an addition – repeat with the two new numbers until the carry is zero. Each round moves the carries at least one position to the left, so after at most 32 rounds they have fallen off the top.

## Negative numbers

In **two's complement**, `−x` is `~x + 1`, and addition of signed numbers is just addition of their 32-bit patterns with wrap-around. C and Rust do that for free with unsigned 32-bit types. Python's integers are unbounded, so a negative carry would shift left forever; mask every step with `0xFFFFFFFF` to simulate 32 bits, and convert back at the end: a pattern with the top bit set stands for `pattern − 2³²` (written as `~(pattern ^ 0xFFFFFFFF)` to stay true to the rules).

## Approach: Carry loop

```
MASK = 0xFFFFFFFF
a, b = a & MASK, b & MASK
while b:
    a, b = (a ^ b) & MASK, ((a & b) << 1) & MASK
return a if a <= 0x7FFFFFFF else ~(a ^ MASK)
```

**Complexity**

- Time: `O(32)` rounds.
- Space: `O(1)`

## Common mistakes

- Forgetting the mask in Python – the loop never ends for mixed signs.
- Shifting signed values in C: left-shifting a negative `int` is undefined behaviour. Use `unsigned`.
