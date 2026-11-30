impl Solution {
    pub fn max_reservoir(walls: Vec<i32>) -> i32 {
        let (mut left, mut right) = (0usize, walls.len() - 1);
        let mut best = 0;
        while left < right {
            let width = (right - left) as i32;
            if walls[left] <= walls[right] {
                best = best.max(walls[left] * width);
                left += 1;
            } else {
                best = best.max(walls[right] * width);
                right -= 1;
            }
        }
        best
    }
}
