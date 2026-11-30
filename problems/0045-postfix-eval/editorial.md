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
