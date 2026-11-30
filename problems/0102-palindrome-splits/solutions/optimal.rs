impl Solution {
    pub fn partition(s: String) -> Vec<Vec<String>> {
        let b = s.as_bytes();
        let n = b.len();
        let mut is_pal = vec![vec![false; n]; n];
        for i in (0..n).rev() {
            for j in i..n {
                is_pal[i][j] = b[i] == b[j] && (j - i < 2 || is_pal[i + 1][j - 1]);
            }
        }
        let mut out = Vec::new();
        Self::build(&s, &is_pal, 0, &mut Vec::new(), &mut out);
        out
    }

    fn build(s: &str, is_pal: &[Vec<bool>], start: usize, pieces: &mut Vec<String>, out: &mut Vec<Vec<String>>) {
        if start == s.len() {
            out.push(pieces.clone());
            return;
        }
        for end in start..s.len() {
            if is_pal[start][end] {
                pieces.push(s[start..=end].to_string());
                Self::build(s, is_pal, end + 1, pieces, out);
                pieces.pop();
            }
        }
    }
}
