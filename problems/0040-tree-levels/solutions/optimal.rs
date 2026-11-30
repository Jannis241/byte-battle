use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn tree_levels(root: Option<Rc<RefCell<TreeNode>>>) -> Vec<Vec<i32>> {
        let mut levels = Vec::new();
        let mut level: Vec<Rc<RefCell<TreeNode>>> = root.into_iter().collect();
        while !level.is_empty() {
            let mut values = Vec::with_capacity(level.len());
            let mut next = Vec::new();
            for node in &level {
                let n = node.borrow();
                values.push(n.val);
                if let Some(l) = &n.left {
                    next.push(Rc::clone(l));
                }
                if let Some(r) = &n.right {
                    next.push(Rc::clone(r));
                }
            }
            levels.push(values);
            level = next;
        }
        levels
    }
}
