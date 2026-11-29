use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn tree_height(root: Option<Rc<RefCell<TreeNode>>>) -> i32 {
        let mut height = 0;
        let mut level: Vec<Rc<RefCell<TreeNode>>> = root.into_iter().collect();
        while !level.is_empty() {
            height += 1;
            let mut children = Vec::new();
            for node in &level {
                let node = node.borrow();
                if let Some(left) = &node.left {
                    children.push(Rc::clone(left));
                }
                if let Some(right) = &node.right {
                    children.push(Rc::clone(right));
                }
            }
            level = children;
        }
        height
    }
}
