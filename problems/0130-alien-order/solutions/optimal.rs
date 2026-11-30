impl Solution {
    pub fn alien_order(words: Vec<String>) -> String {
        let mut present = [false; 26];
        for w in &words {
            for b in w.bytes() {
                present[(b - b'a') as usize] = true;
            }
        }
        let mut edge = [[false; 26]; 26]; // edge[a][b]: a comes before b
        for pair in words.windows(2) {
            let (first, second) = (pair[0].as_bytes(), pair[1].as_bytes());
            match first.iter().zip(second).find(|(a, b)| a != b) {
                Some((&a, &b)) => edge[(a - b'a') as usize][(b - b'a') as usize] = true,
                None if first.len() > second.len() => return String::new(), // word before its own prefix
                None => {}
            }
        }
        let mut indegree = [0; 26];
        for a in 0..26 {
            for b in 0..26 {
                if edge[a][b] {
                    indegree[b] += 1;
                }
            }
        }
        // Kahn's algorithm
        let mut queue: VecDeque<usize> = (0..26).filter(|&c| present[c] && indegree[c] == 0).collect();
        let mut order = String::new();
        while let Some(c) = queue.pop_front() {
            order.push((b'a' + c as u8) as char);
            for d in 0..26 {
                if edge[c][d] {
                    indegree[d] -= 1;
                    if indegree[d] == 0 {
                        queue.push_back(d);
                    }
                }
            }
        }
        let total = present.iter().filter(|&&p| p).count();
        if order.len() == total { order } else { String::new() } // leftovers lie on a cycle
    }
}
