impl Solution {
    pub fn hidden_copies(s: String, t: String) -> i32 {
        let t = t.as_bytes();
        // ways[j]: ways to find t[..j] in the part of s seen so far.
        // Wrapping u64: counts for prefixes of t may overflow, the final answer fits.
        let mut ways = vec![0u64; t.len() + 1];
        ways[0] = 1;
        for ch in s.bytes() {
            for j in (1..=t.len()).rev() {
                // right to left: ways[j - 1] is still the old row
                if ch == t[j - 1] {
                    ways[j] = ways[j].wrapping_add(ways[j - 1]);
                }
            }
        }
        ways[t.len()] as i32
    }
}
