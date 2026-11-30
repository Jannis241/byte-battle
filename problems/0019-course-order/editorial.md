## Intuition

A course can be taken once all of its prerequisites are done. So repeatedly take a course that has **no open prerequisites** left, and remove it from the requirements of the others (Kahn's algorithm). If at some point no such course exists while courses remain, the prerequisites contain a cycle and no order exists.

Model the courses as a directed graph with an edge `before → course` for every prerequisite. A valid order lists every edge from left to right: a **topological order**. It exists exactly when the graph has no cycle.

## Approach 1: Depth-first search

Visit the courses with a DFS that follows the edges. A course is finished when all courses reachable from it are finished; writing each course down when it finishes and reversing the list at the end gives a topological order. Reaching a course that is still "in progress" (on the current DFS path) means there is a cycle.

On a long chain the recursion goes `n` levels deep, so an explicit stack is the robust choice.

**Complexity**

- Time: `O(n + m)` for `m` prerequisites.
- Space: `O(n + m)`

## Approach 2: Kahn's algorithm

For every course count its open prerequisites (`indegree`). Put all courses with count `0` into a queue. Repeatedly take a course from the queue, append it to the order and decrease the count of every course that depends on it; whenever a count drops to `0`, that course joins the queue.

If the order ends up with all `n` courses, it is valid. Otherwise the remaining courses wait on each other in a cycle, and the answer is `[]`.

**Complexity**

- Time: `O(n + m)`
- Space: `O(n + m)`

## Common mistakes

- Reversing the edge direction: `[course, before]` means `before → course`.
- Returning a partial order when there is a cycle instead of an empty array.
- Recursive DFS without a "currently on the path" state misses cycles.
