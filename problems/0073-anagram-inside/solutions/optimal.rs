impl Solution {
    pub fn contains_anagram(pattern: String, text: String) -> bool {
        let (p, t) = (pattern.as_bytes(), text.as_bytes());
        let (m, n) = (p.len(), t.len());
        if m > n {
            return false;
        }
        let (mut need, mut have) = ([0i32; 26], [0i32; 26]);
        for &c in p {
            need[(c - b'a') as usize] += 1;
        }
        for &c in &t[..m] {
            have[(c - b'a') as usize] += 1;
        }
        if need == have {
            return true;
        }
        for right in m..n {
            have[(t[right] - b'a') as usize] += 1;
            have[(t[right - m] - b'a') as usize] -= 1;
            if need == have {
                return true;
            }
        }
        false
    }
}
