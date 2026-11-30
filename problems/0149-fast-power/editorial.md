## Intuition

Multiplying `exponent` times is hopeless for `10¹⁵`. The key identity is `x²ᵏ = (xᵏ)²`: squaring **doubles** the exponent in a single multiplication. Reading the exponent in **binary** tells how to combine the squares:

`x¹³ = x^(8 + 4 + 1) = x⁸ · x⁴ · x¹`, and `13 = 1101₂`.

So walk through the bits of the exponent from the lowest. Keep `square = x, x², x⁴, x⁸, …` by squaring in every step, and multiply it into the result whenever the current bit is 1. That is about `log₂(exponent) ≈ 50` steps instead of `10¹⁵`.

Why can we take the remainder after every step? Because `(a · b) mod m = ((a mod m) · (b mod m)) mod m`. Keeping every intermediate value below `m ≈ 10⁹` means every product stays below `10¹⁸` – it fits into 64 bits.

## Approach 1: Multiply exponent times

```
result = 1
repeat exponent times: result = result * base % MOD
```

**Complexity**

- Time: `O(exponent)` – far too slow.
- Space: `O(1)`

## Approach 2: Square and multiply

```
result, square = 1, base % MOD
while exponent > 0:
    if exponent & 1:                 # this bit is part of the exponent
        result = result * square % MOD
    square = square * square % MOD   # x^(2^k) → x^(2^(k+1))
    exponent >>= 1
return result
```

The recursive version reads the same idea top-down: `x^e = (x^(e/2))² · (x if e is odd)`.

**Complexity**

- Time: `O(log exponent)`
- Space: `O(1)` (the recursive version uses `O(log exponent)` stack).

## Related

The same squaring trick computes Fibonacci numbers with 2 × 2 matrix powers, and it is the core of RSA encryption. For powers of real numbers (`2.5⁻³`), a negative exponent becomes `1 / x^|e|`.

## Common mistakes

- Taking `base % MOD` only at the end: the intermediate products overflow long before.
- Forgetting `base % MOD` at the start: `base` may be as large as `10⁹ > MOD`, and its square would overflow 64 bits in other variants of the problem.
