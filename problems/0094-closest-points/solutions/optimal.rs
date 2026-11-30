use std::collections::BinaryHeap;

impl Solution {
    pub fn k_closest(points: Vec<Vec<i32>>, k: i32) -> Vec<Vec<i32>> {
        let k = k as usize;
        // max-heap by distance: the top is the farthest of the k closest so far
        let mut heap: BinaryHeap<(i32, usize)> = BinaryHeap::with_capacity(k + 1);
        for (i, p) in points.iter().enumerate() {
            let d = p[0] * p[0] + p[1] * p[1];
            if heap.len() < k {
                heap.push((d, i));
            } else if d < heap.peek().unwrap().0 {
                heap.pop();
                heap.push((d, i));
            }
        }
        heap.into_iter().map(|(_, i)| points[i].clone()).collect()
    }
}
