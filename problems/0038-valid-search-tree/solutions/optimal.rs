use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn is_search_tree(root: Option<Rc<RefCell<TreeNode>>>) -> bool {
        // (node, exclusive lower bound, exclusive upper bound) in 64 bits
        let mut stack = vec![(root, i64::MIN, i64::MAX)];
        while let Some((node, low, high)) = stack.pop() {
            if let Some(n) = node {
                let n = n.borrow();
                let v = n.val as i64;
                if v <= low || v >= high {
                    return false;
                }
                stack.push((n.left.clone(), low, v));
                stack.push((n.right.clone(), v, high));
            }
        }
        true
    }
}
