/// Nodes live in one vector; child index 0 means "no child" (0 is the root).
struct PrefixTree {
    children: Vec<[u32; 26]>,
    end: Vec<bool>,
}

impl PrefixTree {
    fn new() -> Self {
        PrefixTree { children: vec![[0; 26]], end: vec![false] }
    }

    fn walk(&self, text: &str) -> Option<usize> {
        let mut node = 0usize;
        for b in text.bytes() {
            let next = self.children[node][(b - b'a') as usize];
            if next == 0 {
                return None;
            }
            node = next as usize;
        }
        Some(node)
    }

    fn insert(&mut self, word: String) {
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

    fn contains(&mut self, word: String) -> bool {
        self.walk(&word).map_or(false, |n| self.end[n])
    }

    fn has_prefix(&mut self, prefix: String) -> bool {
        self.walk(&prefix).is_some()
    }
}
