impl Solution {
    pub fn count_placements(n: i32) -> i32 {
        fn place(full: u32, cols: u32, diag: u32, anti: u32) -> i32 {
            if cols == full {
                return 1;
            }
            let mut count = 0;
            let mut free = full & !(cols | diag | anti);
            while free != 0 {
                let bit = free & free.wrapping_neg();
                free ^= bit;
                count += place(full, cols | bit, ((diag | bit) << 1) & full, (anti | bit) >> 1);
            }
            count
        }
        place((1u32 << n) - 1, 0, 0, 0)
    }
}
