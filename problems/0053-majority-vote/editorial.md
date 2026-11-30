## Intuition

A value that holds more than half of the array survives any process in which it "cancels" one other value at a time – there are not enough other values to cancel all of it.

## Approach 1: Count every candidate

For each vote, count how often its value occurs in the whole array.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Hash map or sorting

Count with a hash map and return the value whose count exceeds `n / 2` (`O(n)` time, `O(n)` space). Or sort: the majority value always occupies the middle position `n / 2` (`O(n log n)`).

## Approach 3: Boyer–Moore voting

Keep a `candidate` and a `count`, starting at `0`:

- if `count == 0`, the current vote becomes the `candidate`;
- a vote for the candidate increases `count`, any other vote decreases it.

Pair up votes: every decrease matches one majority vote with one other vote, and both disappear. Because the majority value has more votes than all others together, some of its votes remain unmatched – so it is the candidate at the end.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- The voting trick only works because a majority is **guaranteed**. Without that guarantee, a second pass must count the candidate to confirm it.
- "More than half" is strict: for `n = 4`, a majority needs 3 votes.
