impl Solution {
    pub fn mirror_bits(n: i64) -> i64 {
        let mut x = n as u32;
        let mut result: u32 = 0;
        for _ in 0..32 {
            // exactly 32 steps: leading zeros matter
            result = (result << 1) | (x & 1); // append x's lowest bit
            x >>= 1;
        }
        result as i64
    }
}
