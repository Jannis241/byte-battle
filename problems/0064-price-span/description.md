Prices of a stock arrive one day at a time. Implement the class `PriceSpan`:

- `PriceSpan()` starts with no prices;
- `next(price)` records today's price and returns today's **span**: the number of consecutive days, ending with today and going backwards, on which the price was **at most** today's price.

Today always counts, so the span is at least `1`.

**Constraints:**

- `1 <= price <= 10⁵`
- at most `10⁵` calls to `next`
