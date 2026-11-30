impl Solution {
    pub fn capture(board: &mut Vec<Vec<char>>) {
        let (rows, cols) = (board.len(), board[0].len());
        let mut stack: Vec<(usize, usize)> = Vec::new();
        for r in 0..rows {
            stack.push((r, 0));
            stack.push((r, cols - 1));
        }
        for c in 0..cols {
            stack.push((0, c));
            stack.push((rows - 1, c));
        }
        while let Some((r, c)) = stack.pop() {
            if r < rows && c < cols && board[r][c] == 'O' {
                board[r][c] = 'S'; // safe: connected to the border
                stack.extend([(r.wrapping_sub(1), c), (r + 1, c), (r, c.wrapping_sub(1)), (r, c + 1)]);
            }
        }
        for row in board.iter_mut() {
            for ch in row.iter_mut() {
                *ch = if *ch == 'S' { 'O' } else { 'X' };
            }
        }
    }
}
