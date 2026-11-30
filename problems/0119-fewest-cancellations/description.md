`meetings[i] = [start, end]` occupies a single room from `start` until `end`; it does **not** occupy the room at its end time, so a meeting may start exactly when another one ends.

Return the **smallest number of meetings to cancel** so that no two of the remaining meetings overlap.

**Constraints:**

- `1 <= meetings.length <= 10⁵`
- `0 <= start < end <= 10⁹`
