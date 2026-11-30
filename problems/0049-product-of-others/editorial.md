## Intuition

The product of all others is the product of everything **left** of `i` times the product of everything **right** of `i`. Both can be built incrementally in one pass each – the left products from the left, the right products from the right – without any division (which would fail on zeros anyway).

## Approach 1: Multiply for every position

For each `i`, multiply all other elements.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)` besides the answer.

## Approach 2: Left and right products

The product of all elements except `nums[i]` splits into two parts:

`answer[i] = (nums[0] · … · nums[i − 1]) · (nums[i + 1] · … · nums[n − 1])`

– the product of everything **left** of `i` times the product of everything **right** of `i`. Both are prefix/suffix products, which can be computed incrementally:

1. Walk from the left with `left = 1`: store `answer[i] = left`, then `left *= nums[i]`.
2. Walk from the right with `right = 1`: `answer[i] *= right`, then `right *= nums[i]`.

Zeros need no special handling – they simply make every product that contains them zero. This is exactly why division does not work: `total / nums[i]` is undefined for `nums[i] = 0`.

**Complexity**

- Time: `O(n)` – two passes.
- Space: `O(1)` besides the answer.

## Common mistakes

- Using division: one zero in the input breaks it, and two zeros even more so.
- Including `nums[i]` itself in the left or right product.
- Forgetting that the output array may serve as the left-product array, which saves memory.
