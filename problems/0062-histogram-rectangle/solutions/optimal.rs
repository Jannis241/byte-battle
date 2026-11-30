impl Solution {
    pub fn largest_rectangle(heights: Vec<i32>) -> i32 {
        let n = heights.len();
        let mut stack: Vec<usize> = Vec::with_capacity(n);
        let mut best = 0;
        for i in 0..=n {
            let h = if i < n { heights[i] } else { 0 }; // sentinel
            while let Some(&top) = stack.last() {
                if heights[top] <= h {
                    break;
                }
                stack.pop();
                let left = stack.last().map(|&l| l as i64).unwrap_or(-1);
                best = best.max(heights[top] * (i as i64 - left - 1) as i32);
            }
            stack.push(i);
        }
        best
    }
}
