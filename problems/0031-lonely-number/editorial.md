## Approach 1: Count each value

For every element, count how often it occurs in the whole array; the one with count 1 is the answer.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Hash map

Count the occurrences of every value in one pass with a hash map, then find the value with count 1.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Approach 3: XOR

The XOR operation has three useful properties:

- `x ^ x = 0` – a value cancels itself;
- `x ^ 0 = x`;
- it is commutative and associative – the order does not matter.

XOR-ing all elements therefore cancels every pair, no matter where the two copies are, and leaves exactly the lonely value. This also works for negative numbers: XOR operates on the two's complement bits, and in Python on the (unbounded) binary representation.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`
