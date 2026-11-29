use std::collections::HashMap;

impl Solution {
    pub fn group_anagrams(words: Vec<String>) -> Vec<Vec<String>> {
        let mut groups: HashMap<[u8; 26], Vec<String>> = HashMap::new();
        for w in words {
            let mut counts = [0u8; 26];
            for b in w.bytes() {
                counts[(b - b'a') as usize] += 1;
            }
            groups.entry(counts).or_default().push(w);
        }
        groups.into_values().collect()
    }
}
