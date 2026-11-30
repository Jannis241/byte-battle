impl Solution {
    pub fn search_matrix(matrix: Vec<Vec<i32>>, target: i32) -> bool {
        let (m, n) = (matrix.len(), matrix[0].len());
        let (mut lo, mut hi) = (0usize, m * n); // half-open
        while lo < hi {
            let k = lo + (hi - lo) / 2;
            let value = matrix[k / n][k % n];
            if value == target {
                return true;
            }
            if value < target {
                lo = k + 1;
            } else {
                hi = k;
            }
        }
        false
    }
}
