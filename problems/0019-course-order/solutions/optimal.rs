use std::collections::VecDeque;

impl Solution {
    pub fn course_order(n: i32, prerequisites: Vec<Vec<i32>>) -> Vec<i32> {
        let n = n as usize;
        let mut dependents: Vec<Vec<usize>> = vec![Vec::new(); n];
        let mut indegree = vec![0usize; n];
        for p in &prerequisites {
            dependents[p[1] as usize].push(p[0] as usize);
            indegree[p[0] as usize] += 1;
        }
        let mut queue: VecDeque<usize> = (0..n).filter(|&c| indegree[c] == 0).collect();
        let mut order = Vec::with_capacity(n);
        while let Some(c) = queue.pop_front() {
            order.push(c as i32);
            for &d in &dependents[c] {
                indegree[d] -= 1;
                if indegree[d] == 0 {
                    queue.push_back(d);
                }
            }
        }
        if order.len() == n {
            order
        } else {
            Vec::new()
        }
    }
}
