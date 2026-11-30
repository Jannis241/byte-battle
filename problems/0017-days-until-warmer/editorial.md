## Intuition

Every day waits for the **next** warmer day. The days that are still waiting form a stack whose temperatures never increase from bottom to top: a colder day cannot wait below a warmer one, because the warmer day answered it when it arrived. When a new day arrives, it answers every waiting day that is colder, from the top down. Each day is pushed and popped once, so the whole pass is linear – the classic **monotonic stack**.

## Approach 1: Look ahead from every day

For each day scan the following days until one is warmer. On a long stretch of equal (or falling) temperatures every scan runs to the end of the array.

**Complexity**

- Time: `O(n²)` in the worst case.
- Space: `O(1)` besides the answer.

## Approach 2: Monotonic stack

Walk through the days from left to right and keep a stack of the days that are still waiting for a warmer day. Their temperatures never increase from bottom to top: if a day were warmer than the one below it, the one below would already have been answered.

For each day `i`:

1. while the day on top of the stack is colder than `temps[i]`, pop it – day `i` is its answer, `i - top` days later;
2. push `i`.

Days left on the stack at the end never see a warmer day and keep the answer `0`.

Every day is pushed once and popped at most once, so the total work is linear even though there is a loop inside the loop.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the stack.

## Common mistakes

- Storing temperatures on the stack instead of indices – the answer is a distance in days.
- Popping on `>=` instead of `>`: an equally warm day is not warmer.
- Forgetting that days left on the stack at the end get 0.
