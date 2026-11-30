impl Solution {
    pub fn is_shuffle(a: String, b: String) -> bool {
        if a.len() != b.len() {
            return false;
        }
        let mut count = [0i32; 26];
        for (x, y) in a.bytes().zip(b.bytes()) {
            count[(x - b'a') as usize] += 1;
            count[(y - b'a') as usize] -= 1;
        }
        count.iter().all(|&c| c == 0)
    }
}
