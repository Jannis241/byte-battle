impl Solution {
    pub fn num_decodings(s: String) -> i32 {
        let b = s.as_bytes();
        let (mut prev2, mut prev1) = (1i32, if b[0] == b'0' { 0 } else { 1 }); // prefixes of length i - 2, i - 1
        for i in 2..=b.len() {
            let mut cur = 0;
            if b[i - 1] != b'0' {
                cur += prev1; // the last code is one digit
            }
            if b[i - 2] == b'1' || (b[i - 2] == b'2' && b[i - 1] <= b'6') {
                cur += prev2; // the last code is 10..26
            }
            prev2 = prev1;
            prev1 = cur;
        }
        prev1
    }
}
