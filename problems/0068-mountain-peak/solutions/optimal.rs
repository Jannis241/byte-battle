impl Solution {
    pub fn peak_index(heights: Vec<i32>) -> i32 {
        let (mut lo, mut hi) = (0usize, heights.len() - 1);
        while lo < hi {
            let mid = lo + (hi - lo) / 2;
            if heights[mid] < heights[mid + 1] {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        lo as i32
    }
}
