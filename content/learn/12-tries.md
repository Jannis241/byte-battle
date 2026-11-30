---
title: Tries
topic: trie
summary: A tree of characters that answers "is this a word?" and "does any word start like this?" in time proportional to the word.
problems: prefix-tree, wildcard-dictionary, word-hunt
---
A trie (prefix tree) stores strings by their characters: the root is the empty prefix, every edge adds one character, and a flag marks nodes where a stored word ends. Words with a common beginning share the same path.

## Structure

```python
class Node:
    def __init__(self):
        self.children = {}     # char -> Node
        self.end = False

def insert(root, word):
    node = root
    for ch in word:
        node = node.children.setdefault(ch, Node())
    node.end = True
```

- **Search:** follow the characters; the word exists if you arrive and `end` is set.
- **Prefix check:** follow the characters; any arrival means some word starts like this.

## Arrays or maps for children?

For a small fixed alphabet (26 lowercase letters), an array of 26 children per node is fast and simple. For large alphabets a hash map per node saves memory. In C and Rust a flat array of nodes with integer indices avoids many small allocations.

## When to use one

- Many queries about prefixes (autocomplete, "starts with").
- Matching many words against a grid or text at once.
- If you only need exact lookups, a hash set is simpler.

## Complexity

Insert and lookup take **O(L)** for a word of length L, independent of how many words are stored. Memory is up to one node per stored character.
