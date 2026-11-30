struct Trie {
    next: Vec<[u32; 26]>,
    word: Vec<i32>,    // index into words, or -1
    pending: Vec<u32>, // words in this subtree that are not found yet
}

impl Solution {
    pub fn find_words(mut board: Vec<Vec<char>>, words: Vec<String>) -> Vec<String> {
        let mut t = Trie { next: vec![[0; 26]], word: vec![-1], pending: vec![0] };
        for (i, w) in words.iter().enumerate() {
            let mut node = 0usize;
            for b in w.bytes() {
                let c = (b - b'a') as usize;
                if t.next[node][c] == 0 {
                    t.next.push([0; 26]);
                    t.word.push(-1);
                    t.pending.push(0);
                    t.next[node][c] = (t.next.len() - 1) as u32;
                }
                node = t.next[node][c] as usize;
                t.pending[node] += 1;
            }
            t.word[node] = i as i32;
        }
        let mut found = Vec::new();
        for r in 0..board.len() {
            for c in 0..board[0].len() {
                Self::dfs(&mut board, r, c, 0, &mut t, &words, &mut found);
            }
        }
        found
    }

    /// Walks the board and the trie together; returns how many words were found below `parent`'s child.
    fn dfs(board: &mut Vec<Vec<char>>, r: usize, c: usize, parent: usize, t: &mut Trie, words: &[String], found: &mut Vec<String>) -> u32 {
        let ch = board[r][c];
        if ch == '#' {
            return 0;
        }
        let node = t.next[parent][(ch as u8 - b'a') as usize] as usize;
        if node == 0 || t.pending[node] == 0 {
            return 0; // no word continues here, or all of them are found already (pruning)
        }
        let mut own = 0;
        if t.word[node] >= 0 {
            found.push(words[t.word[node] as usize].clone());
            t.word[node] = -1;
            t.pending[node] -= 1;
            own = 1;
        }
        board[r][c] = '#';
        let (rows, cols) = (board.len(), board[0].len());
        let mut below = 0;
        if r > 0 {
            below += Self::dfs(board, r - 1, c, node, t, words, found);
        }
        if r + 1 < rows {
            below += Self::dfs(board, r + 1, c, node, t, words, found);
        }
        if c > 0 {
            below += Self::dfs(board, r, c - 1, node, t, words, found);
        }
        if c + 1 < cols {
            below += Self::dfs(board, r, c + 1, node, t, words, found);
        }
        board[r][c] = ch;
        t.pending[node] -= below;
        own + below
    }
}
