Letters are encoded as numbers: `A → 1`, `B → 2`, …, `Z → 26`. A message is encoded by writing these numbers one after another, so `"AJF"` becomes `"1106"`. When decoding, every code is a number from `1` to `26` **without leading zeros** – `"06"` is not a valid code.

Return the number of ways to decode the digit string `s` (0 if there is none).

**Constraints:**

- `1 <= s.length <= 100`
- `s` consists of digits
- the answer fits in a 32-bit signed integer
