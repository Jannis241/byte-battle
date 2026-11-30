impl Solution {
    pub fn min_wiring(points: Vec<Vec<i32>>) -> i32 {
        let n = points.len();
        let mut dist = vec![i32::MAX; n]; // cheapest wire from each point to the tree
        dist[0] = 0;
        let mut in_tree = vec![false; n];
        let mut total = 0;
        for _ in 0..n {
            let mut u = usize::MAX;
            for v in 0..n {
                if !in_tree[v] && (u == usize::MAX || dist[v] < dist[u]) {
                    u = v;
                }
            }
            in_tree[u] = true;
            total += dist[u];
            for v in 0..n {
                if !in_tree[v] {
                    let d = (points[u][0] - points[v][0]).abs() + (points[u][1] - points[v][1]).abs();
                    dist[v] = dist[v].min(d);
                }
            }
        }
        total
    }
}
