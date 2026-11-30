Design a dictionary of words that supports searching with wildcards.

- `WordDictionary()` creates an empty dictionary.
- `addWord(word)` adds `word`.
- `search(pattern)` returns `true` if some added word **matches** `pattern`: both have the same length, and at every position the pattern has either the same letter or a dot `.`, which matches any single letter.

**Constraints:**

- `1 <= word.length, pattern.length <= 25`
- `word` consists of lowercase English letters; `pattern` of lowercase English letters and dots
- every pattern contains **at most 2** dots
- at most `10⁴` calls in total
