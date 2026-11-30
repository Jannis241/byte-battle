Design a stack of integers that can also report its **smallest** element. Implement the class `MinStack`:

- `MinStack()` creates an empty stack;
- `push(val)` puts `val` on top of the stack;
- `pop()` removes the top element;
- `top()` returns the top element;
- `getMin()` returns the smallest element currently in the stack.

Every operation must run in **constant time**.

**Constraints:**

- `-2³¹ <= val <= 2³¹ − 1`
- `pop`, `top` and `getMin` are only called when the stack is not empty
- at most `10⁵` calls in total
