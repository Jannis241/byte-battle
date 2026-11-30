---
title: Bit Manipulation
topic: bit-manipulation
summary: XOR, masks and shifts – tricks that work on the binary representation of numbers.
problems: lonely-number, bit-tally, all-subsets
---
Integers are stored in binary, and processors combine bits very fast. A few operations go a long way:

| Operation | Meaning |
| --- | --- |
| `a & b` | bits set in both |
| `a \| b` | bits set in either |
| `a ^ b` | bits set in exactly one (XOR) |
| `x << k`, `x >> k` | shift left/right by k bits |
| `x & (x - 1)` | x with its lowest set bit removed |
| `x & -x` | only the lowest set bit of x |

## XOR cancels pairs

`x ^ x == 0` and `x ^ 0 == x`, and the order does not matter. XOR-ing all numbers of a list where every value appears twice except one leaves exactly that one:

```python
result = 0
for x in nums:
    result ^= x
return result
```

## Counting bits

`x & (x - 1)` removes one set bit, so counting how often you can apply it counts the ones. For all numbers 0..n at once there is a neat recurrence: `bits[x] = bits[x >> 1] + (x & 1)` – x has the bits of x // 2 plus its last bit.

## Subsets as masks

The subsets of n elements correspond to the numbers 0 … 2ⁿ − 1: bit i says whether element i is included. Looping over masks enumerates all subsets without recursion.

## Language notes

- Python integers are unbounded; `~x` is `-x - 1`, not a 32-bit complement.
- In C, shifting a signed negative value or shifting by ≥ the bit width is undefined – use unsigned types.
- Rust has `count_ones()`, `trailing_zeros()` and friends on all integer types.

## Complexity

Each operation is O(1); typical solutions are **O(n)** or **O(n · bits)**.
