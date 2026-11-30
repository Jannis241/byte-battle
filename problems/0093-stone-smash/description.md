`stones` holds the weights of a pile of stones. In every round, take the **two heaviest** stones, with weights `x <= y`, and smash them together:

- if `x == y`, both are destroyed;
- otherwise the lighter one is destroyed and the heavier one now weighs `y − x` (it goes back on the pile).

Repeat until at most one stone is left. Return its weight, or `0` if none is left.

**Constraints:**

- `1 <= stones.length <= 10⁵`
- `1 <= stones[i] <= 10⁹`
