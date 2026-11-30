## Intuition

Breadth-first search visits the tree level by level when it processes the queue in **rounds**: the queue at the start of a round holds exactly one level. Take that many nodes out, record their values, and put their children in – the next round is the next level.

## Approach 1: Breadth-first search, one level at a time

A queue processes nodes in the order they were added. Starting with the root, the queue always contains the nodes of one level followed by (some of) the next. To separate the levels, remember how many nodes are in the queue at the start of a level:

1. `size = len(queue)`;
2. take exactly `size` nodes out, record their values, and add their children;
3. the recorded values form one level; repeat while the queue is not empty.

Alternatively keep the current level as a list and build the list of the next level from it – no counting needed.

**Complexity**

- Time: `O(n)`
- Space: `O(w)` for the queue, `w` = widest level.

## Approach 2: Depth-first search with depth

Traverse the tree (pre-order, left before right) and pass the depth along. Append each value to `levels[depth]`, creating the list when the depth is reached for the first time. Visiting the left subtree first keeps every level in left-to-right order.

**Complexity**

- Time: `O(n)`
- Space: `O(h)` for the traversal.

## Common mistakes

- Mixing levels because the round size is read after children have been added.
- Putting `null` children into the queue.
- Returning an empty level for an empty tree – the result must be an empty list.
