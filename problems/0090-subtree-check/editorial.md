## Intuition

This problem is built from a smaller one you have solved: Same Tree. "Is `sub` somewhere in `root`?" becomes "is `sub` the same tree as the subtree of **some** node of `root`?" Reusing a solved subproblem inside a traversal is a common way to approach a new tree problem.

## Approach 1: Same-tree check at every node

Traverse `root`; for every node whose value equals `sub`'s root value, run the Same Tree check. Return `true` on the first match.

**Complexity**

- Time: `O(m · n)` in the worst case (many equal values), usually much less because comparisons stop at the first difference.
- Space: `O(h)`

## Approach 2: Serialize and search (linear time)

Write both trees in pre-order, with a marker such as `#` for every missing child and a separator around every value: `,4,1,#,#,2,#,#,`. The markers make the encoding **unique** – two trees have the same string exactly when they are identical – and a subtree's encoding appears as one contiguous piece of the whole tree's encoding. So `sub` is a subtree exactly when its string occurs inside `root`'s string. With a linear string search (KMP, Z-function), this takes `O(m + n)`.

**Complexity**

- Time: `O(m + n)` with KMP (built-in substring search is usually fast, too).
- Space: `O(m + n)`

## Common mistakes

- Accepting a node where `sub` matches only the top part (example 2): the subtree must end exactly where `sub` ends.
- Serializing without null markers or without separators – then `[12]` would "contain" `[2]`, and different shapes could give the same string.
