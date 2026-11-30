## Intuition

Mirroring is like reversing a string of length 32 – but on bits. Take the bits of `n` from the lowest upwards and push each one onto the result from the right; after 32 steps, the first bit taken has travelled to the top.

```
result = 0
for _ in range(32):
    result = (result << 1) | (n & 1)   # append n's lowest bit
    n >>= 1
```

The loop must run **exactly 32 times**: leading zeros of `n` turn into trailing zeros of the result.

## Approach 1: Through a string

Format `n` as a 32-character binary string, reverse it and parse it back. Short, but slower and it hides what happens.

**Complexity**

- Time: `O(32)`
- Space: `O(32)`

## Approach 2: Bit by bit

The loop above.

**Complexity**

- Time: `O(32)` – constant.
- Space: `O(1)`

## Going further: swap blocks

Mirroring 32 bits = swapping the two 16-bit halves, then the 8-bit halves within each half, then 4, 2 and 1 – each step with one mask and two shifts, for example `n = ((n & 0x0000FFFF) << 16) | (n >> 16)`. Five steps instead of 32 – the kind of trick used when this runs billions of times.

## Common mistakes

- Looping `while n > 0` – the leading zeros of `n` are lost.
- In C and Rust, using a signed 32-bit type: the top bit makes the value negative and right shifts may copy the sign bit. Use unsigned types.
