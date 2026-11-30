impl Solution {
    pub fn power_mod(base: i64, exponent: i64) -> i64 {
        const MOD: i64 = 1_000_000_007;
        let (mut result, mut square, mut e) = (1i64, base % MOD, exponent);
        while e > 0 {
            if e & 1 == 1 {
                // this bit of the exponent is set
                result = result * square % MOD;
            }
            square = square * square % MOD; // x^(2^k) -> x^(2^(k+1))
            e >>= 1;
        }
        result
    }
}
