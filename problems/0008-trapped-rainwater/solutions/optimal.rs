impl Solution {
    pub fn trapped_water(heights: Vec<i32>) -> i64 {
        if heights.is_empty() {
            return 0;
        }
        let (mut lo, mut hi) = (0usize, heights.len() - 1);
        let (mut left_max, mut right_max) = (0i64, 0i64);
        let mut water: i64 = 0;
        while lo < hi {
            if heights[lo] <= heights[hi] {
                left_max = left_max.max(heights[lo] as i64);
                water += left_max - heights[lo] as i64;
                lo += 1;
            } else {
                right_max = right_max.max(heights[hi] as i64);
                water += right_max - heights[hi] as i64;
                hi -= 1;
            }
        }
        water
    }
}
