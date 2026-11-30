## Intuition

The `O(n²)` DP asks for every end position: what is the longest rising subsequence ending here? The faster idea keeps, for every length `L`, the **smallest possible last value** of a rising subsequence of length `L`. These tails are sorted, so each new number finds its place by binary search: it either extends the longest subsequence or lowers one tail, which makes future extensions easier.

## Approach 1: Dynamic programming over end positions

Let `len[i]` be the length of the longest rising subsequence that ends with `nums[i]`. Such a subsequence either consists of `nums[i]` alone, or extends one that ends at some earlier `j` with `nums[j] < nums[i]`:

`len[i] = 1 + max(len[j])` over all `j < i` with `nums[j] < nums[i]` (or `1` if there is none).

The answer is the largest `len[i]`.

**Complexity**

- Time: `O(n²)` – too slow for `n = 10⁵`.
- Space: `O(n)`

## Approach 2: Smallest tails + binary search

Maintain an array `tails`, where `tails[L - 1]` is the **smallest possible last value** of any rising subsequence of length `L` seen so far. A smaller tail is always better, because it leaves more room for later elements.

`tails` is strictly increasing: if a subsequence of length `L + 1` ends in `x`, dropping its last element gives one of length `L` ending in something smaller than `x`.

For each number `x`:

- if `x` is larger than every tail, it extends the longest subsequence: append it;
- otherwise find the first tail that is `>= x` and replace it by `x` – there is now a subsequence of that length ending in the smaller value `x`.

Finding that position is a binary search (`bisect_left` in Python, `partition_point` in Rust). Using "first tail `>= x`" rather than "`> x`" keeps the subsequence *strictly* increasing: an equal value never extends a subsequence.

The length of `tails` at the end is the answer. (The contents of `tails` are generally not a valid subsequence themselves – only its length is meaningful.)

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)`

## Common mistakes

- Reading the `tails` array as an actual subsequence – only its length is meaningful.
- Using `bisect_right` (or `<=`): the subsequence must be **strictly** increasing, so equal values replace, not extend.
- Confusing subsequence (any positions) with subarray (contiguous).
