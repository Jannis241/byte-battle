impl Solution {
    pub fn all_orderings(nums: Vec<i32>) -> Vec<Vec<i32>> {
        fn place(nums: &[i32], used: &mut Vec<bool>, path: &mut Vec<i32>, out: &mut Vec<Vec<i32>>) {
            if path.len() == nums.len() {
                out.push(path.clone());
                return;
            }
            for i in 0..nums.len() {
                if !used[i] {
                    used[i] = true;
                    path.push(nums[i]);
                    place(nums, used, path, out);
                    path.pop();
                    used[i] = false;
                }
            }
        }
        let mut out = Vec::new();
        place(&nums, &mut vec![false; nums.len()], &mut Vec::new(), &mut out);
        out
    }
}
