## Intuition

Once a higher price appears, the lower prices before it are hidden behind it forever: any later day that gets past the higher price also gets past them. So you only need to remember the prices that are still "visible" – and they form a **decreasing** sequence. That is a monotonic stack.

## Approach 1: Walk back

Store all prices. For each new price, walk backwards while the prices are at most the new one.

**Complexity**

- `O(n)` per call in the worst case (rising prices), `O(n²)` in total.
- Space: `O(n)`

## Approach 2: Monotonic stack of (price, span)

Keep a stack of pairs `(price, span)` with strictly decreasing prices. For `next(price)`:

1. start with `span = 1`;
2. while the top price is `<= price`, pop it and add its span to `span` – those days (and everything they covered) are part of today's span;
3. push `(price, span)` and return `span`.

Every price is pushed once and popped at most once, so a sequence of `n` calls costs `O(n)` in total.

**Complexity**

- Time: `O(1)` amortized per call.
- Space: `O(n)`

## Common mistakes

- Popping only strictly smaller prices: equal prices also belong to the span ("at most").
- Pushing the bare price and forgetting the span of the popped entries: the days *they* had already covered would be lost.
