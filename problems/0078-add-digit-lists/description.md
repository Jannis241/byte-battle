Two non-negative integers are stored as linked lists of their decimal digits in **reverse order**: the first node holds the ones digit, the next the tens digit, and so on. For example, `342` is stored as `2 → 4 → 3`.

Return their **sum** as a list in the same format. Apart from the number 0 itself, the numbers have no leading zeros.

**Constraints:**

- each list has `1` to `10⁴` nodes
- `0 <= node.val <= 9`
- no leading zeros (the last node is not 0, unless the number is 0)
