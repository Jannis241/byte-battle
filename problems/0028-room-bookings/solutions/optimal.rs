impl Solution {
    pub fn min_rooms(meetings: Vec<Vec<i32>>) -> i32 {
        let mut starts: Vec<i32> = meetings.iter().map(|m| m[0]).collect();
        let mut ends: Vec<i32> = meetings.iter().map(|m| m[1]).collect();
        starts.sort_unstable();
        ends.sort_unstable();
        let (mut running, mut best, mut j) = (0i32, 0i32, 0usize);
        for s in starts {
            while ends[j] <= s {
                running -= 1;
                j += 1;
            }
            running += 1;
            best = best.max(running);
        }
        best
    }
}
