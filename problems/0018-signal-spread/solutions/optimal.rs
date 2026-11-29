use std::cmp::Reverse;
use std::collections::BinaryHeap;

impl Solution {
    pub fn spread_time(n: i32, links: Vec<Vec<i32>>, source: i32) -> i32 {
        let n = n as usize;
        let mut graph: Vec<Vec<(usize, i32)>> = vec![Vec::new(); n];
        for l in &links {
            graph[l[0] as usize].push((l[1] as usize, l[2]));
        }
        let mut dist: Vec<i32> = vec![-1; n];
        let mut heap = BinaryHeap::new();
        heap.push(Reverse((0i32, source as usize)));
        let mut reached = 0;
        while let Some(Reverse((d, u))) = heap.pop() {
            if dist[u] != -1 {
                continue;
            }
            dist[u] = d;
            reached += 1;
            for &(v, t) in &graph[u] {
                if dist[v] == -1 {
                    heap.push(Reverse((d + t, v)));
                }
            }
        }
        if reached == n {
            *dist.iter().max().unwrap()
        } else {
            -1
        }
    }
}
