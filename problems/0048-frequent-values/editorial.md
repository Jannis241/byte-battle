## Intuition

First count – a hash map from value to frequency. Then the question is "which `k` counts are largest?", and there are several ways to answer it: sort the counts, keep a min-heap of size `k`, or put the values into buckets indexed by their count (a count is at most `n`) and read the buckets from the top.

## Approach 1: Count with repeated scans

For every distinct value, count its occurrences by scanning the whole array, then sort the values by count.

**Complexity**

- Time: `O(n · d)` for `d` distinct values – up to 10⁵ · 10⁴ steps.
- Space: `O(d)`

## Approach 2: Hash map and sort

Count all values in one pass with a hash map, sort the `d` distinct values by count (descending) and take the first `k`.

**Complexity**

- Time: `O(n + d log d)`
- Space: `O(d)`

## Approach 3: Hash map and a heap of size k

Keep a min-heap of `(count, value)` with at most `k` entries; when it grows larger, drop the smallest. What remains are the `k` most frequent values: `O(n + d log k)`.

## Approach 4: Bucket by count

A count is a number between `1` and `n`. Put every value into `bucket[count]`, then walk the buckets from `n` down to `1` and collect values until you have `k`. Because the answer is unique, the `k`-th value is never split from equally frequent ones.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Common mistakes

- Sorting the input values instead of the counts.
- A heap that keeps the `k` smallest instead of the `k` largest counts.
- Bucket sort with `n` buckets instead of `n + 1` (a value can occur `n` times).
