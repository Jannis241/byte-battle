impl Solution {
    pub fn is_interleaving(a: String, b: String, mixed: String) -> bool {
        let (a, b, x) = (a.as_bytes(), b.as_bytes(), mixed.as_bytes());
        let (n, m) = (a.len(), b.len());
        if n + m != x.len() {
            return false;
        }
        // ok[j]: a[..i] and b[..j] can form x[..i + j] (row i, updated in place)
        let mut ok = vec![false; m + 1];
        ok[0] = true;
        for j in 1..=m {
            ok[j] = ok[j - 1] && b[j - 1] == x[j - 1];
        }
        for i in 1..=n {
            ok[0] = ok[0] && a[i - 1] == x[i - 1];
            for j in 1..=m {
                let c = x[i + j - 1];
                ok[j] = (ok[j] && a[i - 1] == c) || (ok[j - 1] && b[j - 1] == c);
            }
        }
        ok[m]
    }
}
