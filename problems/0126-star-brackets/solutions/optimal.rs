impl Solution {
    pub fn can_balance(s: String) -> bool {
        // the possible numbers of open brackets form the range lo..=hi
        let (mut lo, mut hi) = (0i32, 0i32);
        for ch in s.bytes() {
            match ch {
                b'(' => { lo += 1; hi += 1; }
                b')' => { lo -= 1; hi -= 1; }
                _ => { lo -= 1; hi += 1; }
            }
            if hi < 0 {
                return false; // too many ')' even if every joker opened
            }
            lo = lo.max(0);
        }
        lo == 0
    }
}
