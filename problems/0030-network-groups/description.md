There are `n` computers, numbered `0` to `n − 1`. Each entry `links[i] = [a, b]` is a cable between computers `a` and `b`; cables work in both directions. Two computers belong to the same **group** if they are connected directly or through other computers.

Return the number of groups.

**Constraints:**

- `1 <= n <= 10⁵`
- `0 <= links.length <= 10⁵`
- `links[i].length == 2`
- `0 <= a, b < n` and `a != b`
- the same pair may be linked more than once
