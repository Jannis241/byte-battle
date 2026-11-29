## Approach 1: A set of words

Keep the inserted words in a hash set. `contains` is a set lookup. `hasPrefix` has to check every stored word with `startsWith` – linear in the number of words.

**Complexity**

- Time: `O(L)` for `insert` and `contains`, `O(n · L)` for `hasPrefix` with `n` stored words.
- Space: `O(total length of all words)`

## Approach 2: Trie

Store the words in a tree of letters. The root stands for the empty string; every node has up to 26 children, one for each possible next letter, and a flag `end` that marks whether a stored word ends here.

- `insert(word)`: walk from the root along the letters of `word`, creating missing children, and set `end` on the last node.
- `contains(word)`: walk along the letters; if a child is missing, the answer is `false`. Otherwise the answer is the `end` flag of the last node.
- `hasPrefix(prefix)`: the same walk, but reaching the last node is enough – every node of the tree lies on the path of some stored word.

Words with a common beginning share their nodes, so the tree never has more nodes than the total length of all inserted words.

Children can be stored in a hash map per node (compact) or in an array of 26 entries (fast; convenient in C and Rust with nodes kept in one growing array and indices instead of pointers).

**Complexity**

- Time: `O(L)` per call, `L` = length of the argument.
- Space: `O(total length of all words · 26)` with child arrays.
