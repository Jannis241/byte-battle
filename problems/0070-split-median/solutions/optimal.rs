impl Solution {
    pub fn median_of_two(a: Vec<i32>, b: Vec<i32>) -> f64 {
        let (a, b) = if a.len() > b.len() { (b, a) } else { (a, b) };
        let (m, n) = (a.len() as i64, b.len() as i64);
        let half = (m + n + 1) / 2;
        let (mut lo, mut hi) = (0i64, m);
        loop {
            let i = (lo + hi) / 2;
            let j = half - i;
            let a_left = if i > 0 { a[(i - 1) as usize] as i64 } else { i64::MIN };
            let a_right = if i < m { a[i as usize] as i64 } else { i64::MAX };
            let b_left = if j > 0 { b[(j - 1) as usize] as i64 } else { i64::MIN };
            let b_right = if j < n { b[j as usize] as i64 } else { i64::MAX };
            if a_left > b_right {
                hi = i - 1;
            } else if b_left > a_right {
                lo = i + 1;
            } else {
                let left = a_left.max(b_left);
                if (m + n) % 2 == 1 {
                    return left as f64;
                }
                return (left + a_right.min(b_right)) as f64 / 2.0;
            }
        }
    }
}
