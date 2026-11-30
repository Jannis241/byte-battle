use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn mirror(root: Option<Rc<RefCell<TreeNode>>>) -> Option<Rc<RefCell<TreeNode>>> {
        let mut stack: Vec<Rc<RefCell<TreeNode>>> = root.iter().cloned().collect();
        while let Some(node) = stack.pop() {
            let mut n = node.borrow_mut();
            let (left, right) = (n.left.take(), n.right.take());
            n.left = right;
            n.right = left;
            stack.extend(n.left.iter().cloned());
            stack.extend(n.right.iter().cloned());
        }
        root
    }
}
