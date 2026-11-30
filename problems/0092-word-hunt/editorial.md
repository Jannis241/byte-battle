## Intuition

Searching one word in a grid is backtracking: walk to a neighbour if it has the next letter, mark the cell as used, undo when returning. For thousands of words, running that search per word repeats the same walks – every word starting with "oa" explores the same paths. A **trie** merges all words into one structure, so a single walk follows *all* words with the current prefix at once and stops the moment no word continues. This combination – backtracking guided by a trie – is the heart of the problem.

## Approach 1: Word Search per word

For every word, start a DFS from every cell.

**Complexity**

- Time: `O(W · m · n · 3ᴸ)` for `W` words of length up to `L` – far too slow for `3 · 10⁴` words.
- Space: `O(L)` recursion.

## Approach 2: One DFS with a trie

1. Insert all words into a trie; store the whole word at its end node.
2. From every cell whose letter is a child of the root, run `dfs(cell, node)`:
   - move to the trie child for the cell's letter; if there is none, return;
   - if that node stores a word, record it and **clear** it (each word once);
   - mark the cell (e.g. replace it by `#`), recurse into the four neighbours, restore the cell.
3. **Pruning:** after returning, if the child node has no children and no word left, remove it from its parent. Later walks then stop earlier – this matters a lot when many words are found.

**Complexity**

- Time: `O(m · n · 3ᴸ)` in the worst case – each start explores at most `4 · 3ᴸ⁻¹` paths – but the trie stops most walks after a few letters.
- Space: `O(total letters)` for the trie.

## Common mistakes

- Reporting a word twice when it can be traced along two paths.
- Forgetting to restore the cell after the recursion.
- Returning as soon as a word is found at a node – longer words may continue below it (`"oat"` and `"oath"`).
