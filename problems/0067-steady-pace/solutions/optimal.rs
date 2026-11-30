impl Solution {
    pub fn min_pace(piles: Vec<i32>, hours: i32) -> i32 {
        let fast_enough = |k: i64| piles.iter().map(|&p| (p as i64 + k - 1) / k).sum::<i64>() <= hours as i64;
        let (mut lo, mut hi) = (1i64, *piles.iter().max().unwrap() as i64);
        while lo < hi {
            let mid = lo + (hi - lo) / 2;
            if fast_enough(mid) {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        lo as i32
    }
}
