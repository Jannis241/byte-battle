impl Solution {
    pub fn matches_pattern(s: String, p: String) -> bool {
        let (s, p) = (s.as_bytes(), p.as_bytes());
        let (n, m) = (s.len(), p.len());
        let fits = |c: u8, x: u8| x == b'.' || x == c;
        // mt[i][j]: s[..i] matches p[..j]
        let mut mt = vec![vec![false; m + 1]; n + 1];
        mt[0][0] = true;
        for j in 2..=m {
            mt[0][j] = p[j - 1] == b'*' && mt[0][j - 2]; // x*y*... can match ""
        }
        for i in 1..=n {
            for j in 1..=m {
                mt[i][j] = if p[j - 1] == b'*' {
                    // the unit matches nothing, or one more letter
                    mt[i][j - 2] || (fits(s[i - 1], p[j - 2]) && mt[i - 1][j])
                } else {
                    fits(s[i - 1], p[j - 1]) && mt[i - 1][j - 1]
                };
            }
        }
        mt[n][m]
    }
}
