Implement a **prefix tree** (also called *trie*) that stores words and answers two kinds of questions quickly.

Implement the class `PrefixTree`:

- `PrefixTree()` creates an empty prefix tree.
- `void insert(string word)` stores `word`. Inserting the same word twice has no further effect.
- `bool contains(string word)` returns `true` if `word` was inserted before.
- `bool hasPrefix(string prefix)` returns `true` if some inserted word starts with `prefix`.

The time of each call should depend only on the length of its argument, not on the number of stored words.

**Constraints:**

- `1 <= word.length, prefix.length <= 200`
- `word` and `prefix` consist of lowercase English letters.
- At most `3 · 10⁴` calls are made to `insert`, `contains` and `hasPrefix` in total.
