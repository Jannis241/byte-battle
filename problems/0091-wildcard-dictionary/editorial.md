## Intuition

A trie answers "is this exact word stored?" by walking one path. A dot means "any letter here", so at that point the walk must try **every** branch – a depth-first search over the trie. Because the pattern has at most two dots, the search branches at most twice; everywhere else it follows a single path. Tries plus DFS is a recurring combination (Word Hunt is the next step).

## Approach 1: List of words

Store all words; for a search, compare the pattern with every word of the same length, letter by letter.

**Complexity**

- Time: `O(n · L)` per search for `n` stored words.
- Space: `O(total letters)`

## Approach 2: Trie with DFS

`addWord` inserts into a trie as usual and marks the end node. `search(pattern)` runs `dfs(node, i)`:

- `i == len(pattern)` → return whether `node` ends a word;
- `pattern[i]` is a letter → continue in that child (if it exists);
- `pattern[i]` is a dot → return `true` if `dfs(child, i + 1)` succeeds for **any** child.

**Complexity**

- Time: `O(L)` per `addWord`; a search follows one path except at the two dots, where it fans out to at most 26 children each – `O(26² · L)` in the worst case.
- Space: `O(total letters)` for the trie.

## Common mistakes

- Returning `true` when the pattern is a **prefix** of a stored word – the end mark must be checked.
- Stopping after the first child at a dot instead of trying the others when it fails.
