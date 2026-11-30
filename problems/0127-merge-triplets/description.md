You are given a list of `triplets`, each of the form `[a, b, c]`, and a `target` triplet.

You may choose **one or more** of the triplets and **merge** them: the result is the position-wise maximum. For example, merging `[2, 5, 3]` and `[1, 7, 5]` gives `[2, 7, 5]`.

Return `true` if some choice of triplets merges into exactly `target`.

**Constraints:**

- `1 <= triplets.length <= 10⁵`
- `triplets[i].length == target.length == 3`
- `1 <= triplets[i][j], target[j] <= 1000`
