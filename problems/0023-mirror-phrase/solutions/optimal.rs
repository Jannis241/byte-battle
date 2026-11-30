impl Solution {
    pub fn is_mirror_phrase(s: String) -> bool {
        let b = s.as_bytes();
        if b.is_empty() {
            return true;
        }
        let (mut left, mut right) = (0usize, b.len() - 1);
        while left < right {
            while left < right && !b[left].is_ascii_alphanumeric() {
                left += 1;
            }
            while left < right && !b[right].is_ascii_alphanumeric() {
                right -= 1;
            }
            if b[left].to_ascii_lowercase() != b[right].to_ascii_lowercase() {
                return false;
            }
            left += 1;
            right = right.saturating_sub(1);
        }
        true
    }
}
