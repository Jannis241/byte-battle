impl Solution {
    pub fn can_form_runs(mut hand: Vec<i32>, run_length: i32) -> bool {
        let k = run_length as usize;
        if hand.len() % k != 0 {
            return false;
        }
        hand.sort_unstable();
        // distinct values with their counts, in increasing order
        let mut vals: Vec<i64> = Vec::new();
        let mut cnts: Vec<usize> = Vec::new();
        for &h in &hand {
            if vals.last() == Some(&(h as i64)) {
                *cnts.last_mut().unwrap() += 1;
            } else {
                vals.push(h as i64);
                cnts.push(1);
            }
        }
        for i in 0..vals.len() {
            let c = cnts[i];
            if c == 0 {
                continue;
            }
            // the smallest remaining value must start c runs: vals[i], vals[i] + 1, ...
            for j in 0..k {
                let at = i + j;
                if at >= vals.len() || vals[at] != vals[i] + j as i64 || cnts[at] < c {
                    return false;
                }
                cnts[at] -= c;
            }
        }
        true
    }
}
