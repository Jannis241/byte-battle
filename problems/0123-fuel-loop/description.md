`n` fuel stations lie on a circular road. Station `i` sells `fuel[i]` units of fuel, and driving from station `i` to the next station `(i + 1) % n` uses `cost[i]` units.

Your car has an unlimited tank and starts **empty** at a station of your choice, where it takes the fuel. Return the index of a starting station from which you can drive **once around the whole circle** in the direction of increasing indices, taking all the fuel at each station on the way. The tank may become exactly empty, but never negative.

If several stations work, return the **smallest** index. If none works, return `-1`.

**Constraints:**

- `n == fuel.length == cost.length`
- `1 <= n <= 10⁵`
- `0 <= fuel[i], cost[i] <= 10⁴`
