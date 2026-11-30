## Intuition

The numbers can have ten thousand digits – far too many for any integer type. But you do not need the numbers as a whole: written addition works digit by digit with a carry, and the lists already give you the digits in the right order (ones first).

## Approach 1: Convert, add, convert back

Read both lists into big integers, add, write the digits of the sum. This needs arbitrary-precision arithmetic (available in Python, not in C or Rust's standard library).

**Complexity**

- Time: `O(m + n)` with big integers.
- Space: `O(m + n)`

## Approach 2: Digit-by-digit addition

Walk both lists together with `carry = 0`. At each step, `total = digitA + digitB + carry` (a missing digit counts as 0); append `total % 10` to the result and keep `carry = total / 10`. Continue while either list has nodes **or** `carry` is not 0.

**Complexity**

- Time: `O(max(m, n))`
- Space: `O(1)` besides the result.

## Common mistakes

- Stopping when the shorter list ends.
- Forgetting the final carry (`5 + 5 = 10` needs two digits).
