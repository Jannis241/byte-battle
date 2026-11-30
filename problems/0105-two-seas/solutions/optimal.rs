impl Solution {
    pub fn both_seas(heights: Vec<Vec<i32>>) -> Vec<Vec<i32>> {
        let (rows, cols) = (heights.len(), heights[0].len());
        let climb = |starts: Vec<(usize, usize)>| -> Vec<Vec<bool>> {
            let mut seen = vec![vec![false; cols]; rows];
            for &(r, c) in &starts {
                seen[r][c] = true;
            }
            let mut stack = starts;
            while let Some((r, c)) = stack.pop() {
                let neighbours = [(r.wrapping_sub(1), c), (r + 1, c), (r, c.wrapping_sub(1)), (r, c + 1)];
                for (nr, nc) in neighbours {
                    if nr < rows && nc < cols && !seen[nr][nc] && heights[nr][nc] >= heights[r][c] {
                        seen[nr][nc] = true;
                        stack.push((nr, nc));
                    }
                }
            }
            seen
        };
        let blue = climb((0..cols).map(|c| (0, c)).chain((0..rows).map(|r| (r, 0))).collect());
        let green = climb((0..cols).map(|c| (rows - 1, c)).chain((0..rows).map(|r| (r, cols - 1))).collect());
        let mut out = Vec::new();
        for r in 0..rows {
            for c in 0..cols {
                if blue[r][c] && green[r][c] {
                    out.push(vec![r as i32, c as i32]);
                }
            }
        }
        out
    }
}
