## Intuition

Negative numbers turn the order around when squared: `-4` is smaller than `3`, but `16` is larger than `9`. The squares are large at **both ends** of the array and small in the middle – so the largest remaining square is always at one of the two ends.

## Approach 1: Square and sort

Square every value and sort the result.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)` for the answer.

## Approach 2: Two pointers from the ends

Keep `left = 0` and `right = n − 1` and fill the answer from the **back**, position `k = n − 1` downwards:

- if `|nums[left]| > |nums[right]|`, the largest square is `nums[left]²` – write it to `k` and move `left` right;
- otherwise write `nums[right]²` and move `right` left.

Each step places one value, so after `n` steps the answer is complete and sorted.

**Complexity**

- Time: `O(n)`
- Space: `O(1)` besides the answer.

## Common mistakes

- Filling from the front: the *smallest* square can be anywhere in the middle, so there is no simple rule for it.
- `10⁴ · 10⁴ = 10⁸` still fits into 32 bits, but in other variants the squares would not – keep an eye on the value range.
