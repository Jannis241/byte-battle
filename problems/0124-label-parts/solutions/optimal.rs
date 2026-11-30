impl Solution {
    pub fn split_labels(s: String) -> Vec<i32> {
        let b = s.as_bytes();
        let mut last = [0usize; 26];
        for (i, &ch) in b.iter().enumerate() {
            last[(ch - b'a') as usize] = i;
        }
        let (mut parts, mut start, mut end) = (Vec::new(), 0usize, 0usize);
        for (i, &ch) in b.iter().enumerate() {
            end = end.max(last[(ch - b'a') as usize]); // the part must reach this letter's last copy
            if i == end {
                // nothing in s[start..=i] occurs later
                parts.push((i - start + 1) as i32);
                start = i + 1;
            }
        }
        parts
    }
}
