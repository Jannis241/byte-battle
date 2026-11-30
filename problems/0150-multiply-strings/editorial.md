## Intuition

On paper, you multiply every digit of one number with every digit of the other and write each product at the right place, then add up with carries. The "right place" has a simple formula: counting positions **from the right** (units = position 0), digit `a[i]` sits at position `n − 1 − i` and `b[j]` at `m − 1 − j`, so their product belongs to position `(n − 1 − i) + (m − 1 − j)`.

That means we do not have to build and add `m` shifted rows. Add every digit product directly into a slot array of length `n + m` (the product never has more digits), and propagate all carries at the end in a single pass from the right.

## Approach: Slot array, one carry pass

```
slots = [0] * (n + m)                     # slots[k] = position k from the right
for i in range(n):
    for j in range(m):
        slots[(n - 1 - i) + (m - 1 - j)] += digit(a[i]) * digit(b[j])
carry = 0
for k in range(n + m):
    total = slots[k] + carry
    slots[k] = total % 10
    carry = total // 10
strip zeros at the high end (keep at least one digit), then read the slots backwards
```

The slot sums stay small: at most `min(n, m) · 81 ≤ 81 000` before carrying.

**Complexity**

- Time: `O(n · m)`
- Space: `O(n + m)`

## Going further

For very long numbers there are faster methods: Karatsuba multiplication splits each number in halves and needs only three half-size products instead of four – `O(n^1.585)`. Big-integer libraries switch to it (and to FFT-based methods) for large inputs.

## Common mistakes

- Forgetting the leading zeros of the slot array – `"999" · "0"` must be `"0"`, not `"000000"`.
- Carrying inside the double loop with the wrong position – collecting first and carrying once is simpler.
