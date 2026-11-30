## Intuition

Merging two lists takes the smaller head again and again. With `k` lists, the question "which head is smallest?" is asked once per node – a **min-heap** of the current heads answers it in `O(log k)`. Merging the lists in pairs, like merge sort, reaches the same `O(N log k)`.

Let `N` be the total number of nodes.

## Approach 1: Pick the smallest head again and again

Look at the heads of all `k` lists, take the smallest, append it to the result and advance that list. Every one of the `N` steps scans all `k` heads.

**Complexity**

- Time: `O(N · k)` – up to 10⁹ steps for 10⁴ lists.
- Space: `O(1)` besides the result.

## Approach 2: Min-heap of heads

Put the head of every non-empty list into a min-heap ordered by value. Then repeat:

1. pop the smallest node and append it to the result (a dummy head makes the first append like all others);
2. if that node has a successor, push the successor.

The heap never holds more than `k` nodes, so each step costs `O(log k)`. In Python, push tuples `(value, list index, node)` – the index breaks ties, since nodes themselves cannot be compared. In Rust, `BinaryHeap` is a max-heap; wrap the keys in `Reverse`.

**Complexity**

- Time: `O(N log k)`
- Space: `O(k)` for the heap.

## Approach 3: Merge in pairs

Merging two sorted lists takes time proportional to their length. Merge lists 0 and 1, 2 and 3, … – after one round `k/2` lists remain, after `log k` rounds one. Every node takes part in `log k` merges, which gives the same `O(N log k)` without a heap.

## Common mistakes

- Merging the lists one after another into a growing result: `O(N · k)`.
- Pushing nodes with equal values into a heap that cannot compare nodes (Python) – add a tie-breaker such as an index.
- Forgetting empty lists in the input.
