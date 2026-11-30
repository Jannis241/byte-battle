impl Solution {
    pub fn longest_same_run(s: String, k: i32) -> i32 {
        let b = s.as_bytes();
        let mut count = [0i32; 26];
        let (mut left, mut max_count) = (0usize, 0i32);
        for right in 0..b.len() {
            let i = (b[right] - b'A') as usize;
            count[i] += 1;
            max_count = max_count.max(count[i]);
            if (right - left + 1) as i32 - max_count > k {
                count[(b[left] - b'A') as usize] -= 1;
                left += 1;
            }
        }
        (b.len() - left) as i32
    }
}
