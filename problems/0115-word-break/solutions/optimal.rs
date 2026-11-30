use std::collections::HashSet;

impl Solution {
    pub fn word_break(s: String, words: Vec<String>) -> bool {
        let longest = words.iter().map(|w| w.len()).max().unwrap_or(0);
        let set: HashSet<&str> = words.iter().map(|w| w.as_str()).collect();
        let n = s.len();
        let mut ok = vec![false; n + 1]; // ok[i]: s[..i] can be split into words
        ok[0] = true;
        for i in 1..=n {
            for j in i.saturating_sub(longest)..i {
                if ok[j] && set.contains(&s[j..i]) {
                    ok[i] = true;
                    break;
                }
            }
        }
        ok[n]
    }
}
