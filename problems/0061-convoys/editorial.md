## Intuition

What happens to a car is decided entirely by the cars **in front** of it. So sort the cars by position and process them from the front of the road backwards. Instead of simulating the movement, compare **arrival times**: a car that would arrive no earlier than the convoy in front of it can never be held up by it, so it leads a new convoy.

## Approach 1: Compare with every car ahead

Sort by position. A car leads its own convoy exactly when its own time is larger than the time of **every** car ahead. Checking all cars ahead for every car takes quadratic time.

**Complexity**

- Time: `O(n²)`
- Space: `O(n)`

## Approach 2: Sort, then one pass from the front

Sort the cars by position, closest to the target first. Keep the arrival time `lead` of the convoy directly in front (start with no convoy). For each car with time `t = (target − position) / speed`:

- if `t > lead`, it never catches up – it starts a new convoy: `lead = t`, count it;
- otherwise it catches up (at the latest at the target) and joins the convoy in front.

The convoy times seen this way only increase – this is a monotonic stack where only the top matters, so one variable is enough.

To avoid floating-point trouble, compare `t₁ = d₁ / s₁` with `t₂ = d₂ / s₂` as `d₁ · s₂` vs. `d₂ · s₁` in 64-bit integers.

**Complexity**

- Time: `O(n log n)` for sorting.
- Space: `O(n)`

## Common mistakes

- Processing from the back of the road: a car's fate depends on the cars ahead, which you would not know yet.
- Using `>=` instead of `>`: cars arriving at the same moment meet at the target and form **one** convoy.
- Floating-point division can make two equal times differ in the last bit.
