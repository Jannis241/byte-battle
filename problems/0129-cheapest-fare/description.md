There are `n` cities numbered `0` to `n − 1`. `flights[i] = [from, to, price]` is a one-way flight from `from` to `to`.

Return the **cheapest price** to travel from `src` to `dst` with **at most `k` stops** in between (that is, at most `k + 1` flights). Return `-1` if no such route exists.

**Constraints:**

- `2 <= n <= 100`
- `0 <= flights.length <= n · (n − 1)`
- `flights[i] = [from, to, price]` with `0 <= from, to < n`, `from != to` and `1 <= price <= 10⁴`
- There is at most one flight from any city to any other city.
- `0 <= src, dst, k < n` and `src != dst`
