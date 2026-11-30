## Intuition

Peeling digits off the end and appending them to a new number reverses them:

```
digit = x % 10
x //= 10
result = result * 10 + digit
```

The interesting part is **overflow**: the reverse of a 10-digit number may be larger than `2³¹ − 1 = 2147483647`. With only 32-bit integers, `result * 10 + digit` itself would already overflow, so the check must happen **before** that step:

- if `result > 214748364` (`= ⌊(2³¹ − 1) / 10⌋`), multiplying by 10 overflows;
- if `result == 214748364`, it overflows exactly when `digit > 7`.

Negative numbers mirror this with `−214748364` and `−8`. (For a 10-digit input, the last digit appended is the input's first digit, at most 2 – so the `== ` case never actually triggers, but checking it costs nothing and makes the reasoning complete.)

## Approach 1: Strings and big integers

Reverse the decimal string, parse it, check the range. Correct, but it dodges the actual question.

## Approach 2: Digits with an overflow guard

```
result = 0
while x != 0:
    digit = remainder of x / 10, with the sign of x   # -123 → -3
    x = x / 10 rounded toward zero
    if result > 214748364 or (result == 214748364 and digit > 7):
        return 0
    if result < -214748364 or (result == -214748364 and digit < -8):
        return 0
    result = result * 10 + digit
return result
```

**Complexity**

- Time: `O(log |x|)` – one step per digit.
- Space: `O(1)`

## Language notes

- C and Rust: `%` and `/` round toward zero, so `-123 % 10 == -3` – exactly what the loop needs.
- Python: `%` and `//` round toward minus infinity (`-123 % 10 == 7`). Work with `abs(x)` and put the sign back at the end, or use `math.fmod`-style helpers.

## Common mistakes

- Checking for overflow **after** the multiplication – in C that is already undefined behaviour.
- Using `abs(x)` for `x = −2³¹` in a 32-bit type: its absolute value does not fit.
