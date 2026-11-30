impl Solution {
    pub fn common_thread(a: String, b: String) -> i32 {
        let (a, b) = (a.as_bytes(), b.as_bytes());
        let n = b.len();
        let mut prev = vec![0i32; n + 1];
        let mut cur = vec![0i32; n + 1];
        for &ch in a {
            for j in 1..=n {
                cur[j] = if ch == b[j - 1] { prev[j - 1] + 1 } else { cur[j - 1].max(prev[j]) };
            }
            std::mem::swap(&mut prev, &mut cur);
        }
        prev[n]
    }
}
