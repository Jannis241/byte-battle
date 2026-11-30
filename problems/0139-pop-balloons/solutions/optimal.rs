impl Solution {
    pub fn max_pop_score(nums: Vec<i32>) -> i32 {
        let mut v = vec![1];
        v.extend(nums);
        v.push(1);
        let m = v.len();
        let mut best = vec![vec![0i32; m]; m]; // best[l][r]: pop everything strictly between l and r
        for length in 2..m {
            for l in 0..m - length {
                let r = l + length;
                let mut top = 0;
                for k in l + 1..r {
                    // k is popped last: l and r are its neighbours then
                    top = top.max(best[l][k] + v[l] * v[k] * v[r] + best[k][r]);
                }
                best[l][r] = top;
            }
        }
        best[0][m - 1]
    }
}
