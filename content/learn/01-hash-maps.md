---
title: Hash Maps and Sets
topic: hash-table
summary: Trade memory for time – remember what you have seen and answer "is it there?" in constant time.
problems: pair-sum, anagram-groups, frequent-values, target-sum-ranges, unique-run, lru-cache
---
A hash map stores key → value pairs and finds a key in **O(1)** on average, no matter how many keys it holds. A hash set is the same without values. Whenever a brute-force solution keeps asking *"have I seen X before?"* or *"how often did Y occur?"*, a hash map usually removes one whole loop.

## The pattern: look back instead of looking everywhere

Instead of comparing every element with every other element (O(n²)), walk through the input once and keep what you have seen in a map:

```python
seen = {}                      # value -> index
for i, x in enumerate(nums):
    if target - x in seen:     # the partner appeared earlier
        return [seen[target - x], i]
    seen[x] = i
```

Look up *before* you insert, so an element is never paired with itself.

## Choosing the key

The art is in the key:

- **Grouping:** words that are anagrams of each other share the same sorted letters – use that as the key and collect the words in a list per key.
- **Counting:** `count[x] += 1` turns "how often" questions into a single pass.
- **Prefix sums as keys:** the number of subarrays with sum `k` is the number of earlier prefix sums equal to `current - k`.

## Pitfalls

- A map costs memory – **O(n)** extra space is the usual price.
- Mutable things (lists) cannot be keys in Python; use tuples or strings.
- In C there is no built-in hash map. Sorting (O(n log n)) or a small hand-written open-addressing table are the usual replacements.

## Complexity

Insert, lookup and delete are O(1) on average and O(n) in the (rare) worst case.
