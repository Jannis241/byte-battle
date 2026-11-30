impl Solution {
    pub fn longest_palindrome(s: String) -> String {
        let b = s.as_bytes();
        let n = b.len() as i64;
        let (mut best_start, mut best_len) = (0usize, 1usize);
        for centre in 0..(2 * n - 1) {
            let (mut left, mut right) = (centre / 2, (centre + 1) / 2); // a character or the gap after it
            while left >= 0 && right < n && b[left as usize] == b[right as usize] {
                left -= 1;
                right += 1;
            }
            let length = (right - left - 1) as usize;
            if length > best_len {
                best_start = (left + 1) as usize;
                best_len = length;
            }
        }
        s[best_start..best_start + best_len].to_string()
    }
}
