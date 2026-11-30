use std::collections::{HashMap, HashSet};

impl Solution {
    pub fn shortest_chain(start: String, goal: String, words: Vec<String>) -> i32 {
        if !words.contains(&goal) {
            return 0;
        }
        let len = start.len();
        let pattern = |w: &[u8], i: usize| -> Vec<u8> {
            let mut p = w.to_vec();
            p[i] = b'*';
            p
        };
        let mut buckets: HashMap<Vec<u8>, Vec<&str>> = HashMap::new();
        for w in &words {
            for i in 0..len {
                buckets.entry(pattern(w.as_bytes(), i)).or_default().push(w.as_str());
            }
        }
        let mut seen: HashSet<&str> = HashSet::new();
        seen.insert(start.as_str());
        let mut level: Vec<&str> = vec![start.as_str()];
        let mut length = 1;
        while !level.is_empty() {
            length += 1;
            let mut next = Vec::new();
            for w in level {
                for i in 0..len {
                    if let Some(list) = buckets.remove(&pattern(w.as_bytes(), i)) {
                        for v in list {
                            if v == goal {
                                return length;
                            }
                            if seen.insert(v) {
                                next.push(v);
                            }
                        }
                    }
                }
            }
            level = next;
        }
        0
    }
}
