impl Solution {
    pub fn edit_cost(source: String, target: String) -> i32 {
        let (s, t) = (source.as_bytes(), target.as_bytes());
        let n = t.len();
        let mut prev: Vec<i32> = (0..=n as i32).collect();
        let mut cur = vec![0i32; n + 1];
        for i in 1..=s.len() {
            cur[0] = i as i32;
            for j in 1..=n {
                cur[j] = if s[i - 1] == t[j - 1] {
                    prev[j - 1]
                } else {
                    1 + prev[j - 1].min(prev[j]).min(cur[j - 1])
                };
            }
            std::mem::swap(&mut prev, &mut cur);
        }
        prev[n]
    }
}
