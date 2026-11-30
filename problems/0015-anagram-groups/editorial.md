## Intuition

Anagrams have the same letters, so they share a **canonical form**: the sorted letters, or the 26 letter counts. Use that form as a hash map key and every word walks straight into its group – no pairwise comparisons needed.

## Approach 1: Compare every pair

For each word that is not yet in a group, start a new group and add every later word whose letter counts are equal. Comparing two words of length `L` takes `O(L)`.

**Complexity**

- Time: `O(n² · L)`
- Space: `O(n · L)`

## Approach 2: Canonical key + hash map

All anagrams of a word share one canonical form: the word with its letters sorted (`"stone"`, `"notes"` and `"onset"` all become `"enost"`). Put every word into a hash map under its key; each map entry is one group.

Instead of sorting, the 26 letter counts can serve as the key, which costs `O(L)` instead of `O(L log L)` per word.

In C, a hash map is not at hand: compute the key of every word, sort the word indices by key, and cut the sorted sequence into runs of equal keys.

**Complexity**

- Time: `O(n · L log L)` with sorted keys, `O(n · L)` with counts.
- Space: `O(n · L)`

## Common mistakes

- Using a set of letters as the key: `"aab"` and `"abb"` would end up together.
- Dropping duplicate words – every word of the input must appear in a group.
- In C or Rust, building the key with a separator-less count string (`"1" "11"` vs. `"11" "1"`) – use a fixed-width or separated encoding.
