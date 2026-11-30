Balloons stand in a row; balloon `i` shows the number `nums[i]`. When you pop a balloon, you score

`left · value · right`

where `value` is its own number and `left`/`right` are the numbers of its **current** neighbours. A missing neighbour (at either end of the row) counts as `1`. After a pop, the two neighbours of the popped balloon become adjacent.

Pop all balloons and return the **highest total score** you can reach.

**Constraints:**

- `1 <= nums.length <= 200`
- `0 <= nums[i] <= 100`
