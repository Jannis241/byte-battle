`meetings[i] = [start, end]` describes a meeting that occupies a room from time `start` until time `end`. A meeting does **not** occupy the room at its end time: another meeting can start in the same room at exactly `end`.

Return the **smallest number of rooms** needed so that every meeting gets a room and no room hosts two meetings at once.

**Constraints:**

- `1 <= meetings.length <= 10⁵`
- `meetings[i].length == 2`
- `0 <= start < end <= 10⁹`
