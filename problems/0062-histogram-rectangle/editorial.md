## Intuition

Every candidate rectangle has a **lowest bar**, and its height equals that bar. So for each bar, ask: how wide can a rectangle of exactly this height be? It extends left and right until the first bar that is **lower** – the "previous smaller" and "next smaller" element. Finding the next smaller element for all positions is exactly what a monotonic stack does.

## Approach 1: Expand from every bar

For each bar, walk left and right while the neighbours are at least as high.

**Complexity**

- Time: `O(n²)` – think of all bars having the same height.
- Space: `O(1)`

## Approach 2: Monotonic stack

Walk through the bars and keep a stack of indices whose heights **increase** from bottom to top. Append a sentinel bar of height `0` at the end so that everything is popped eventually.

For each index `i`, while the bar on top is higher than `heights[i]`:

1. pop it – call it `top`; bar `i` is its **next smaller** bar;
2. the new top of the stack (or "nothing", i.e. `−1`) is its **previous smaller** bar;
3. the rectangle with height `heights[top]` spans the bars between them: width `i − newTop − 1`.

Then push `i`. Every index is pushed and popped once.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the stack.

The largest area is `10⁴ · 10⁵ = 10⁹`, which fits into a 32-bit integer.

## Common mistakes

- Forgetting the sentinel: bars still on the stack at the end never get measured.
- Width off by one: between the previous smaller bar `l` and the next smaller bar `r` there are `r − l − 1` bars.
- Equal heights: popping on `>=` or `>` both work, as long as the width uses the new top of the stack.
