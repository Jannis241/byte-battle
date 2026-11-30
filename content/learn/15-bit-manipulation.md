---
title: Bit Manipulation
topic: bit-manipulation
summary: XOR, masks and shifts – tricks that work on the binary representation of numbers.
problems: lonely-number, missing-number, bit-tally, mirror-bits, add-without-plus, reverse-digits, all-subsets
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

The same cancellation finds a **missing** value: XOR everything that *should* be there (`0 … n`) with everything that *is* there, and only the gap survives (Missing Number). Unlike a sum, XOR can never overflow.

## Building numbers bit by bit

`n & 1` reads the lowest bit and `n >> 1` drops it; `(r << 1) | bit` appends a bit on the right. Reading from one number and appending to another reverses the bit order (Mirror the Bits) – just like reversing digits with `% 10`, `// 10` and `* 10 +`. When a fixed width matters, loop exactly that many times: leading zeros count.

## Addition from scratch

For single bits, the sum is `x ^ y` and the carry is `x & y`. For whole numbers this works on all positions at once: `a + b == (a ^ b) + ((a & b) << 1)`. Repeat until the carry is zero (Add Without Plus).

## Two's complement and overflow

A signed 32-bit integer stores `−x` as the bit pattern of `2³² − x`: the top bit has the weight `−2³¹`. Adding the bit patterns with wrap-around therefore adds signed numbers correctly – which is why hardware needs only one adder.

When results may leave the 32-bit range, check **before** the operation that overflows: `result * 10 + digit` overflows exactly when `result > (2³¹ − 1) / 10`, or when it is equal and `digit > 7` (Reverse the Digits).

## Counting bits

`x & (x - 1)` removes one set bit, so counting how often you can apply it counts the ones. For all numbers 0..n at once there is a neat recurrence: `bits[x] = bits[x >> 1] + (x & 1)` – x has the bits of x // 2 plus its last bit.

## Subsets as masks

The subsets of n elements correspond to the numbers 0 … 2ⁿ − 1: bit i says whether element i is included. Looping over masks enumerates all subsets without recursion.

## Language notes

- Python integers are unbounded; `~x` is `-x - 1`, not a 32-bit complement. To simulate 32 bits, mask with `& 0xFFFFFFFF` and turn patterns with the top bit set back into negative numbers at the end.
- Python's `%` and `//` round toward minus infinity (`-7 // 2 == -4`); C and Rust round toward zero (`-7 / 2 == -3`).
- In C, shifting a signed negative value or shifting by ≥ the bit width is undefined – use unsigned types.
- Rust has `count_ones()`, `trailing_zeros()` and friends on all integer types.

## Complexity

Each operation is O(1); typical solutions are **O(n)** or **O(n · bits)**.
