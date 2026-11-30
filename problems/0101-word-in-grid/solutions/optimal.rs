impl Solution {
    pub fn exist(mut board: Vec<Vec<char>>, word: String) -> bool {
        let mut have = [0usize; 128];
        let mut need = [0usize; 128];
        for row in &board {
            for &ch in row {
                have[ch as usize] += 1;
            }
        }
        let mut w: Vec<char> = word.chars().collect();
        for &ch in &w {
            need[ch as usize] += 1;
        }
        if (0..128).any(|i| need[i] > have[i]) {
            return false; // not enough of some letter
        }
        if have[w[0] as usize] > have[w[w.len() - 1] as usize] {
            w.reverse(); // start from the rarer end
        }
        for r in 0..board.len() {
            for c in 0..board[0].len() {
                if Self::trace(&mut board, r, c, &w, 0) {
                    return true;
                }
            }
        }
        false
    }

    fn trace(board: &mut Vec<Vec<char>>, r: usize, c: usize, w: &[char], i: usize) -> bool {
        if board[r][c] != w[i] {
            return false;
        }
        if i == w.len() - 1 {
            return true;
        }
        board[r][c] = '#'; // mark as used
        let (rows, cols) = (board.len(), board[0].len());
        let found = (r > 0 && Self::trace(board, r - 1, c, w, i + 1))
            || (r + 1 < rows && Self::trace(board, r + 1, c, w, i + 1))
            || (c > 0 && Self::trace(board, r, c - 1, w, i + 1))
            || (c + 1 < cols && Self::trace(board, r, c + 1, w, i + 1));
        board[r][c] = w[i]; // unmark
        found
    }
}
