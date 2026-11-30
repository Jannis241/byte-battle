`board` is a grid of lowercase letters and `words` a list of distinct words. Return every word that can be **traced** on the board, in any order.

A word is traced by a path of cells, one per letter, where consecutive cells are horizontal or vertical neighbours. A cell may be used at most **once** within the same word.

**Constraints:**

- `1 <= rows, columns <= 12`
- `1 <= words.length <= 3 · 10⁴`, `1 <= words[i].length <= 10`
- the board and the words consist of lowercase English letters; the words are distinct
