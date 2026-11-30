impl Solution {
    pub fn subsets_with_dup(mut nums: Vec<i32>) -> Vec<Vec<i32>> {
        nums.sort_unstable();
        let mut out = Vec::new();
        Self::build(&nums, 0, &mut Vec::new(), &mut out);
        out
    }

    fn build(nums: &[i32], start: usize, path: &mut Vec<i32>, out: &mut Vec<Vec<i32>>) {
        out.push(path.clone());
        for i in start..nums.len() {
            if i > start && nums[i] == nums[i - 1] {
                continue; // this value was already tried as the next element
            }
            path.push(nums[i]);
            Self::build(nums, i + 1, path, out);
            path.pop();
        }
    }
}
