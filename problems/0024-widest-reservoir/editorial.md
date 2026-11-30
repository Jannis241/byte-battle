## Intuition

Start with the widest pair: the two outer walls. The amount is limited by the **lower** wall. Moving the higher wall inwards can never help – the width shrinks and the height stays limited by the lower wall – so the lower wall can be discarded for good. Repeating this discards one wall per step, so `n − 1` steps examine every pair that could matter.

## Approach 1: All pairs

Compute `min(walls[i], walls[j]) · (j − i)` for every pair `i < j` and keep the maximum.

**Complexity**

- Time: `O(n²)` – about 5 · 10⁹ pairs for 10⁵ walls, far too slow.
- Space: `O(1)`

## Approach 2: Two pointers from the outside in

Start with the outermost walls `left = 0` and `right = n − 1` – the widest reservoir. Then repeatedly move the **lower** of the two walls one step inwards.

Why is it safe to give up the lower wall? Say `walls[left] <= walls[right]`. Every reservoir that still uses `left` together with some wall `k` with `left < k < right` is

- narrower than the current one, and
- at most `walls[left]` high, because `left` is part of it.

So none of them can beat the reservoir `(left, right)` we just measured. `left` has nothing more to offer and can be dropped. (If both walls have the same height, either can go.)

Each step removes one wall from consideration, so after `n − 1` steps the pointers meet and every candidate that could be the best has been measured.

The largest possible amount is `10⁴ · (10⁵ − 1) < 2³¹`, so 32-bit integers are enough.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Moving the higher wall, which can skip the best pair.
- Thinking the walls in between hold water back – here they do not matter.
- Overflow when multiplying height and width in 32-bit arithmetic, if heights are large.
