impl Solution {
    /// The same DP as the memoized DFS, computed in topological order (Kahn's algorithm)
    /// so that long paths need no deep recursion.
    pub fn longest_climb(grid: Vec<Vec<i32>>) -> i32 {
        let (m, n) = (grid.len(), grid[0].len());
        let dirs = [(1i32, 0i32), (-1, 0), (0, 1), (0, -1)];
        let neighbours = |r: usize, c: usize| {
            dirs.iter().filter_map(move |&(dr, dc)| {
                let (nr, nc) = (r as i32 + dr, c as i32 + dc);
                if nr >= 0 && nc >= 0 && (nr as usize) < m && (nc as usize) < n {
                    Some((nr as usize, nc as usize))
                } else {
                    None
                }
            })
        };
        // larger[r][c]: number of larger neighbours not yet removed
        let mut larger = vec![vec![0; n]; m];
        let mut layer = Vec::new();
        for r in 0..m {
            for c in 0..n {
                larger[r][c] = neighbours(r, c).filter(|&(nr, nc)| grid[nr][nc] > grid[r][c]).count();
                if larger[r][c] == 0 {
                    layer.push((r, c)); // a path can only end here
                }
            }
        }
        let mut length = 0;
        while !layer.is_empty() {
            length += 1;
            let mut next = Vec::new();
            for &(r, c) in &layer {
                for (nr, nc) in neighbours(r, c) {
                    if grid[nr][nc] < grid[r][c] {
                        larger[nr][nc] -= 1;
                        if larger[nr][nc] == 0 {
                            next.push((nr, nc));
                        }
                    }
                }
            }
            layer = next;
        }
        length
    }
}
