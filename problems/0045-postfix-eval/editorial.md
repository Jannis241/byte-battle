## Intuition

In postfix notation an operator always applies to the **two most recent** values. A stack keeps exactly those: push numbers, and for an operator pop two values, combine them and push the result. At the end the stack holds the value of the whole expression.

## Approach 1: Rewrite the list again and again

Find the first operator, combine it with the two numbers right before it, and replace the three tokens by the result. Repeat until one number is left. Each rewrite moves the rest of the list.

**Complexity**

- Time: `O(n²)`
- Space: `O(n)`

## Approach 2: A stack of values

Read the tokens from left to right with a stack of numbers:

- a number is pushed;
- an operator pops `b` (the **top**) and then `a`, computes `a op b` and pushes the result.

At the end the stack holds exactly one value – the result. The order matters for `-` and `/`: the value pushed **first** is the left operand.

Truncating division: C, Rust and Java truncate towards zero already. Python's `//` rounds **down**, so `-7 // 2 == -4`. Compute the quotient of the absolute values and attach the sign, or use `int(a / b)` – which is exact here because all values fit into 32 bits.

A token like `"-3"` is a number, not an operator: check for the four operator strings exactly.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Common mistakes

- Swapping the operands of `-` and `/`: the value popped **first** is the right operand.
- Python's `//` rounds towards minus infinity; the problem needs truncation towards zero – use `int(a / b)`.
- Parsing negative numbers like `-3` as the operator `-`.
