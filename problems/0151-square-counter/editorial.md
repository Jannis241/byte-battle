## Intuition

A square with sides parallel to the axes is fully determined by **two diagonal corners**. The query point `q` is one corner; if we pick the stored point `p` diagonally opposite, the other two corners must be `(q.x, p.y)` and `(p.x, q.y)` – nothing left to search for. `p` is a valid diagonal partner when `|p.x − q.x| == |p.y − q.y| ≠ 0`.

Duplicates multiply: if `p` was added twice and `(q.x, p.y)` three times, those are `2 · 3` different choices. So store a **count per point** and sum `count[p] · count[(q.x, p.y)] · count[(p.x, q.y)]` over all diagonal partners `p`.

## Approach 1: Try all triples

For every triple of stored points, check whether it completes a square with `q`.

**Complexity**

- Time: `O(N³)` per `count` (or `O(N²)` when the diagonal is fixed and the other two corners are searched in a list).
- Space: `O(N)`

## Approach 2: Diagonal partner and a counter

```
add(p):    count[p] += 1;  if p is new: remember it in a list of distinct points
count(q):
    total = 0
    for p in distinct points:
        if abs(p.x - q.x) == abs(p.y - q.y) != 0:
            total += count[p] * count[(q.x, p.y)] * count[(p.x, q.y)]
    return total
```

**Complexity**

- Time: `O(1)` per `add`, `O(P)` per `count` for `P` distinct points.
- Space: `O(P)`

Iterating only over the stored points that share `q.x` (a map from `x` to the `y` values seen) is a common variant: pick the corner above or below `q`, and the side length is fixed.

## Common mistakes

- Counting squares of area 0 – the diagonal partner must not coincide with `q`.
- Treating duplicates as one point; each copy is a separate choice.
