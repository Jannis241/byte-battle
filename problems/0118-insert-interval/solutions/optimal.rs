impl Solution {
    pub fn insert_interval(intervals: Vec<Vec<i32>>, new_interval: Vec<i32>) -> Vec<Vec<i32>> {
        let (mut start, mut end) = (new_interval[0], new_interval[1]);
        let mut out = Vec::with_capacity(intervals.len() + 1);
        let mut i = 0;
        while i < intervals.len() && intervals[i][1] < start {
            out.push(intervals[i].clone()); // ends before the new interval starts
            i += 1;
        }
        while i < intervals.len() && intervals[i][0] <= end {
            start = start.min(intervals[i][0]); // overlaps: grow the new interval
            end = end.max(intervals[i][1]);
            i += 1;
        }
        out.push(vec![start, end]);
        out.extend_from_slice(&intervals[i..]); // starts after the new interval ends
        out
    }
}
