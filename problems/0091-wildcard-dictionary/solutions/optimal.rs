/// Trie nodes in one vector; child index 0 means "no child" (0 is the root).
struct WordDictionary {
    children: Vec<[u32; 26]>,
    end: Vec<bool>,
}

impl WordDictionary {
    fn new() -> Self {
        WordDictionary { children: vec![[0; 26]], end: vec![false] }
    }

    fn add_word(&mut self, word: String) {
        let mut node = 0usize;
        for b in word.bytes() {
            let c = (b - b'a') as usize;
            if self.children[node][c] == 0 {
                self.children.push([0; 26]);
                self.end.push(false);
                self.children[node][c] = (self.children.len() - 1) as u32;
            }
            node = self.children[node][c] as usize;
        }
        self.end[node] = true;
    }

    fn dfs(&self, mut node: usize, pattern: &[u8]) -> bool {
        for (i, &b) in pattern.iter().enumerate() {
            if b == b'.' {
                return self.children[node].iter().any(|&child| child != 0 && self.dfs(child as usize, &pattern[i + 1..]));
            }
            let next = self.children[node][(b - b'a') as usize];
            if next == 0 {
                return false;
            }
            node = next as usize;
        }
        self.end[node]
    }

    fn search(&mut self, pattern: String) -> bool {
        self.dfs(0, pattern.as_bytes())
    }
}
