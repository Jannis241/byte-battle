`prices[i]` is the price of a share on day `i`. You may complete as many trades as you like (buy one share, later sell it), with two rules:

- You can hold **at most one** share at a time: sell before you buy again.
- After selling, you must **rest for one day**: you cannot buy on the day right after a sale.

Return the **maximum profit**.

**Constraints:**

- `1 <= prices.length <= 10⁵`
- `0 <= prices[i] <= 10⁴`
