---
title: Prefix Sums
topic: prefix-sum
summary: Precompute running totals once and get the sum of any range in O(1).
problems: target-sum-ranges, product-of-others, best-window-sum, best-stretch
---
The prefix sum `p[i]` is the sum of the first `i` elements, with `p[0] = 0`. The sum of the range `a[l..r]` is then simply `p[r + 1] - p[l]` – no loop needed.

```python
p = [0]
for x in a:
    p.append(p[-1] + x)
range_sum = p[r + 1] - p[l]
```

## Counting ranges with a target sum

A range `l..r` sums to `k` exactly when `p[r + 1] - p[l] == k`, i.e. when an earlier prefix sum equals `p[r + 1] - k`. Count earlier prefix sums in a hash map while you walk:

```python
count = {0: 1}
total = ranges = 0
for x in a:
    total += x
    ranges += count.get(total - k, 0)
    count[total] = count.get(total, 0) + 1
```

This works with negative numbers, where a sliding window does not.

## Prefix and suffix products

The product of all elements except `a[i]` is the product of everything left of `i` times everything right of `i`. Two passes – one from the left, one from the right – compute it without division, which also handles zeros correctly.

## The best range

The best sum of a contiguous range is `max(p[r] - min(p[l] for l < r))` – walk once and keep the smallest prefix seen so far. That is Kadane's algorithm in another form.

## Overflow

Sums of 10⁵ values up to 10⁹ do not fit in 32 bits – use `long` / `i64` / `long long`.

## Complexity

**O(n)** to build, **O(1)** per range query, **O(n)** extra space.
