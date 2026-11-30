impl Solution {
    pub fn fewest_cancellations(mut meetings: Vec<Vec<i32>>) -> i32 {
        meetings.sort_unstable_by_key(|m| m[1]); // earliest end first
        let (mut kept, mut free_at) = (0, i32::MIN);
        for m in &meetings {
            if m[0] >= free_at {
                kept += 1;
                free_at = m[1];
            }
        }
        meetings.len() as i32 - kept
    }
}
