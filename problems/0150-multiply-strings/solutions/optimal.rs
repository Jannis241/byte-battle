impl Solution {
    pub fn multiply_digits(a: String, b: String) -> String {
        let (a, b) = (a.as_bytes(), b.as_bytes());
        let (n, m) = (a.len(), b.len());
        let mut slots = vec![0u32; n + m]; // slots[k]: position k counted from the right
        for i in 0..n {
            for j in 0..m {
                slots[(n - 1 - i) + (m - 1 - j)] += ((a[i] - b'0') * (b[j] - b'0')) as u32;
            }
        }
        let mut carry = 0;
        for slot in slots.iter_mut() {
            // one carry pass from the right
            let total = *slot + carry;
            *slot = total % 10;
            carry = total / 10;
        }
        while slots.len() > 1 && *slots.last().unwrap() == 0 {
            slots.pop(); // strip leading zeros, keep one digit
        }
        slots.iter().rev().map(|&d| (b'0' + d as u8) as char).collect()
    }
}
