Design a data structure that stores points on a grid and counts squares:

- `SquareCounter()` creates an empty structure.
- `add(point)` stores `point = [x, y]`. The same point may be added several times; every copy counts separately.
- `count(point)` returns the number of ways to choose **three stored points** that form an **axis-aligned square with positive area** together with the query point. The query point itself is not stored.

**Constraints:**

- `point.length == 2` and `0 <= x, y <= 1000`
- At most `3000` calls to `add` and `count` in total.
