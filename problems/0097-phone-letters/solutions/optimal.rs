const KEYS: [&str; 10] = ["", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"];

impl Solution {
    pub fn letter_combinations(digits: String) -> Vec<String> {
        let mut out = Vec::new();
        if !digits.is_empty() {
            Self::build(digits.as_bytes(), &mut String::new(), &mut out);
        }
        out
    }

    fn build(digits: &[u8], path: &mut String, out: &mut Vec<String>) {
        if path.len() == digits.len() {
            out.push(path.clone());
            return;
        }
        for letter in KEYS[(digits[path.len()] - b'0') as usize].chars() {
            path.push(letter);
            Self::build(digits, path, out);
            path.pop();
        }
    }
}
