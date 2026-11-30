Design a key–value store that remembers **every** value a key ever had. Implement the class `TimeStore`:

- `TimeStore()` creates an empty store;
- `set(key, value, timestamp)` stores `value` for `key` at time `timestamp`;
- `get(key, timestamp)` returns the value that `key` had at time `timestamp`: the value of the latest `set` for this key with a timestamp `<= timestamp`. If there is none, return the empty string `""`.

**Constraints:**

- `1 <= key.length, value.length <= 20`; keys and values consist of lowercase English letters and digits
- `1 <= timestamp <= 10⁷`
- the timestamps of all `set` calls are **strictly increasing**
- at most `10⁵` calls in total
