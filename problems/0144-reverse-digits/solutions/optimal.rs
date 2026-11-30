impl Solution {
    pub fn reverse_digits(mut x: i32) -> i32 {
        let mut result: i32 = 0;
        while x != 0 {
            let digit = x % 10; // keeps the sign of x: -123 % 10 == -3
            x /= 10;
            // check before multiplying, using only 32-bit values
            if result > i32::MAX / 10 || (result == i32::MAX / 10 && digit > 7) {
                return 0;
            }
            if result < i32::MIN / 10 || (result == i32::MIN / 10 && digit < -8) {
                return 0;
            }
            result = result * 10 + digit;
        }
        result
    }
}
