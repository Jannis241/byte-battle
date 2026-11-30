## Intuition

Without the cooldown, you would simply collect every price increase. The rest day couples neighbouring trades, so we need a DP. The trick is to describe each day by the **situation** you are in at its end – a small *state machine*:

- **hold** – you own a share.
- **sold** – you sold a share today (so tomorrow you must rest).
- **rest** – you own nothing and did not sell today (you are free to buy tomorrow).

Transitions from day `i − 1` to day `i` with price `p`:

- `hold = max(hold, rest − p)` – keep holding, or buy today (only from **rest**, never right after a sale).
- `sold = hold + p` – sell the share held yesterday.
- `rest = max(rest, sold)` – stay out, or yesterday's sale cools down.

Each state stores the best profit for that situation, so the table has 3 columns and `n` rows – and only the last row is needed.

## Approach 1: DP over the next buy day

`best[i]` = the best profit from day `i` on when you are free to buy. Either skip day `i`, or buy on day `i` and sell on some day `j > i`, continuing from `best[j + 2]`.

**Complexity**

- Time: `O(n²)`
- Space: `O(n)`

## Approach 2: State machine

```
hold, sold, rest = -inf, 0, 0
for p in prices:
    hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
return max(sold, rest)
```

All three right-hand sides use **yesterday's** values – the simultaneous assignment takes care of that.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Updating the states one after another with today's values: then you could buy on the day of a sale.
- Starting `hold` at 0 – you cannot hold a share before buying one.
