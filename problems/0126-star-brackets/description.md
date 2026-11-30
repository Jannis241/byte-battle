The string `s` consists of `'('`, `')'` and the joker `'*'`. Every joker can be replaced by `'('`, by `')'` or by nothing, independently of the others.

Return `true` if the jokers can be chosen so that the brackets are **balanced**: every `'('` is closed by a later `')'`, and every `')'` closes an earlier `'('`. The empty string is balanced.

**Constraints:**

- `1 <= s.length <= 10⁵`
- `s[i]` is `'('`, `')'` or `'*'`.
