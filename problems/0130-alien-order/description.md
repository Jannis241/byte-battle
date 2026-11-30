An alien language uses lowercase English letters, but in an **unknown order**. You are given a list of `words` that is sorted according to that alphabet. Words are compared like in a dictionary: at the first position where two words differ, the word with the earlier letter comes first; if one word is a prefix of the other, the shorter one comes first.

Return a string that contains **every letter appearing in `words` exactly once**, in an order consistent with the sorted list. If several orders are consistent, return any of them. If no order is consistent, return the empty string `""`.

**Constraints:**

- `1 <= words.length <= 10⁴`
- `1 <= words[i].length <= 100`
- The total number of characters is at most `2 · 10⁵`.
- `words[i]` consists of lowercase English letters.
