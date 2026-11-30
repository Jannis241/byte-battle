impl Solution {
    pub fn count_palindromes(s: String) -> i32 {
        let b = s.as_bytes();
        let n = b.len() as i64;
        let mut count = 0;
        for centre in 0..(2 * n - 1) {
            let (mut left, mut right) = (centre / 2, (centre + 1) / 2);
            while left >= 0 && right < n && b[left as usize] == b[right as usize] {
                count += 1; // s[left..=right] is a palindrome
                left -= 1;
                right += 1;
            }
        }
        count
    }
}
