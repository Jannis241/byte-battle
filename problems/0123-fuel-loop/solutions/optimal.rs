impl Solution {
    pub fn loop_start(fuel: Vec<i32>, cost: Vec<i32>) -> i32 {
        let (mut total, mut tank, mut start) = (0i64, 0i64, 0usize);
        for i in 0..fuel.len() {
            let gain = (fuel[i] - cost[i]) as i64;
            total += gain;
            tank += gain;
            if tank < 0 {
                // starting at `start` fails here – so does every station up to i
                start = i + 1;
                tank = 0;
            }
        }
        if total >= 0 { start as i32 } else { -1 }
    }
}
