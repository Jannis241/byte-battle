use std::collections::HashMap;

/// Doubly linked list stored in vectors; index 0 is a sentinel.
/// next[0] is the least recently used entry, prev[0] the most recently used one.
struct LRUCache {
    capacity: usize,
    map: HashMap<i32, usize>,
    keys: Vec<i32>,
    vals: Vec<i32>,
    prev: Vec<usize>,
    next: Vec<usize>,
}

impl LRUCache {
    fn new(capacity: i32) -> Self {
        LRUCache {
            capacity: capacity as usize,
            map: HashMap::new(),
            keys: vec![0],
            vals: vec![0],
            prev: vec![0],
            next: vec![0],
        }
    }

    fn unlink(&mut self, i: usize) {
        let (p, n) = (self.prev[i], self.next[i]);
        self.next[p] = n;
        self.prev[n] = p;
    }

    fn push_recent(&mut self, i: usize) {
        let last = self.prev[0];
        self.next[last] = i;
        self.prev[i] = last;
        self.next[i] = 0;
        self.prev[0] = i;
    }

    fn get(&mut self, key: i32) -> i32 {
        match self.map.get(&key) {
            None => -1,
            Some(&i) => {
                self.unlink(i);
                self.push_recent(i);
                self.vals[i]
            }
        }
    }

    fn put(&mut self, key: i32, value: i32) {
        if let Some(&i) = self.map.get(&key) {
            self.vals[i] = value;
            self.unlink(i);
            self.push_recent(i);
            return;
        }
        let i = if self.map.len() == self.capacity {
            let oldest = self.next[0];
            self.unlink(oldest);
            let old_key = self.keys[oldest];
            self.map.remove(&old_key);
            oldest
        } else {
            self.keys.push(0);
            self.vals.push(0);
            self.prev.push(0);
            self.next.push(0);
            self.keys.len() - 1
        };
        self.keys[i] = key;
        self.vals[i] = value;
        self.map.insert(key, i);
        self.push_recent(i);
    }
}
