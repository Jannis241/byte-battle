use std::collections::VecDeque;

impl Solution {
    pub fn can_finish(n: i32, prerequisites: Vec<Vec<i32>>) -> bool {
        let n = n as usize;
        let mut needs = vec![0u32; n]; // in-degree
        let mut unlocks: Vec<Vec<usize>> = vec![Vec::new(); n];
        for p in &prerequisites {
            needs[p[0] as usize] += 1;
            unlocks[p[1] as usize].push(p[0] as usize);
        }
        let mut ready: VecDeque<usize> = (0..n).filter(|&c| needs[c] == 0).collect();
        let mut done = 0;
        while let Some(c) = ready.pop_front() {
            done += 1;
            for &next in &unlocks[c] {
                needs[next] -= 1;
                if needs[next] == 0 {
                    ready.push_back(next);
                }
            }
        }
        done == n // courses on a cycle never become ready
    }
}
