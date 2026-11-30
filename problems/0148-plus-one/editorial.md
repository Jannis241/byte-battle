## Intuition

With up to 10 000 digits the number does not fit into any integer type, so do what you would do on paper: add 1 to the last digit and carry to the left.

- A digit below 9 simply grows by one – the carry stops, and everything to its left stays the same.
- A 9 turns into 0 and passes the carry on.

Only if **every** digit is 9 does the carry fall off the left end; then the answer is `1` followed by `n` zeros.

## Approach: Carry from the right

```
for i from n - 1 down to 0:
    if digits[i] < 9:
        digits[i] += 1
        return digits
    digits[i] = 0
return [1] + digits        # all digits were 9
```

**Complexity**

- Time: `O(n)` in the worst case, `O(1)` on average (most numbers do not end in 9).
- Space: `O(1)` besides the output.

## Common mistakes

- Converting to an integer: it overflows in C and Rust, and in Python it is slow for long numbers.
- Forgetting the all-9 case, where the result is one digit longer.
