impl Solution {
    pub fn can_reach_end(hops: Vec<i32>) -> bool {
        let mut reach = 0usize;
        for (i, &h) in hops.iter().enumerate() {
            if i > reach {
                return false;
            }
            reach = reach.max(i + h as usize);
        }
        true
    }
}
