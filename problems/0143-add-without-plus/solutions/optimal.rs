impl Solution {
    pub fn add_bits(a: i32, b: i32) -> i32 {
        // unsigned 32-bit values wrap around, which is two's complement addition
        let (mut a, mut b) = (a as u32, b as u32);
        while b != 0 {
            let carry = (a & b) << 1; // the carries, moved to where they belong
            a ^= b; // sum without carries
            b = carry;
        }
        a as i32
    }
}
