impl Solution {
    pub fn can_attend_all(mut meetings: Vec<Vec<i32>>) -> bool {
        meetings.sort_unstable();
        meetings.windows(2).all(|w| w[0][1] <= w[1][0]) // no meeting starts before the previous one ends
    }
}
