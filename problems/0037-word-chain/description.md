A **word chain** from `start` to `goal` is a sequence of words where

- the first word is `start` and the last word is `goal`,
- each word differs from the previous one in **exactly one position** (the length never changes), and
- every word after `start` appears in the list `words`.

Return the number of words in the **shortest** chain from `start` to `goal`, or `0` if there is none. `start` does not have to be in `words`.

**Constraints:**

- `1 <= start.length <= 10`
- `start.length == goal.length == words[i].length`
- `start != goal`
- `1 <= words.length <= 5000`
- all strings consist of lowercase English letters; the words in `words` are different
