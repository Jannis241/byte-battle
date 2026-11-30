impl Solution {
    pub fn majority(votes: Vec<i32>) -> i32 {
        let (mut candidate, mut count) = (0, 0);
        for v in votes {
            if count == 0 {
                candidate = v;
            }
            count += if v == candidate { 1 } else { -1 };
        }
        candidate
    }
}
