impl Solution {
    pub fn longest_unique_run(s: String) -> i32 {
        let mut last = [usize::MAX; 128];
        let (mut left, mut best) = (0usize, 0usize);
        for (right, &b) in s.as_bytes().iter().enumerate() {
            let seen = last[b as usize];
            if seen != usize::MAX && seen >= left {
                left = seen + 1;
            }
            last[b as usize] = right;
            best = best.max(right - left + 1);
        }
        best as i32
    }
}
