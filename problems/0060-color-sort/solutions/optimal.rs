impl Solution {
    pub fn sort_colors(colors: &mut Vec<i32>) {
        // signed so that high can drop below low without wrapping
        let (mut low, mut mid, mut high) = (0usize, 0usize, colors.len() as isize - 1);
        while (mid as isize) <= high {
            match colors[mid] {
                0 => {
                    colors.swap(low, mid);
                    low += 1;
                    mid += 1;
                }
                1 => mid += 1,
                _ => {
                    colors.swap(mid, high as usize);
                    high -= 1;
                }
            }
        }
    }
}
