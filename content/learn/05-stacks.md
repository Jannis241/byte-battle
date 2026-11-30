---
title: Stacks and Monotonic Stacks
topic: stack
summary: Last in, first out – for matching brackets, evaluating expressions and finding the next greater element.
problems: balanced-brackets, min-stack, postfix-eval, days-until-warmer, price-span, convoys, histogram-rectangle, trapped-rainwater
---
A stack only lets you touch its top: `push`, `pop`, `peek`, all in **O(1)**. That fits every problem where the most recent open thing has to be closed first.

## Matching and nesting

Brackets close in reverse order of opening, so push every opener and pop on every closer:

```python
pairs = {')': '(', ']': '[', '}': '{'}
stack = []
for ch in s:
    if ch in pairs:
        if not stack or stack.pop() != pairs[ch]:
            return False
    else:
        stack.append(ch)
return not stack
```

Postfix expressions work the same way: numbers are pushed, an operator pops its two operands and pushes the result.

## Extra information per entry

A stack can carry more than values. A stack that always knows its minimum stores, next to every value, the minimum of everything below it – then `getMin` is just a look at the top.

## Monotonic stacks

For "the next greater element" keep a stack whose values never increase from bottom to top. A new, larger value pops everything smaller than itself – and is exactly the answer for each popped element:

```python
waiting = []                       # indices, temperatures non-increasing
for i, t in enumerate(temps):
    while waiting and temps[waiting[-1]] < t:
        j = waiting.pop()
        answer[j] = i - j
    waiting.append(i)
```

Every index is pushed and popped once, so the nested loop is still **O(n)** overall.

## Complexity

Each operation is O(1); a single pass with a stack is **O(n)** time and up to **O(n)** space.
