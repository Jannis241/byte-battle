use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn is_balanced(root: Option<Rc<RefCell<TreeNode>>>) -> bool {
        // pre-order list of (node, parent); walking it backwards visits children before parents
        type Node = Rc<RefCell<TreeNode>>;
        let mut order: Vec<(Node, Option<usize>, bool)> = Vec::new(); // (node, parent, is_left)
        let mut stack: Vec<(Node, Option<usize>, bool)> = root.into_iter().map(|r| (r, None, false)).collect();
        while let Some((node, parent, is_left)) = stack.pop() {
            let idx = order.len();
            {
                let n = node.borrow();
                if let Some(l) = &n.left {
                    stack.push((Rc::clone(l), Some(idx), true));
                }
                if let Some(r) = &n.right {
                    stack.push((Rc::clone(r), Some(idx), false));
                }
            }
            order.push((node, parent, is_left));
        }
        let mut left_h = vec![0i32; order.len()];
        let mut right_h = vec![0i32; order.len()];
        for i in (0..order.len()).rev() {
            if (left_h[i] - right_h[i]).abs() > 1 {
                return false;
            }
            let h = 1 + left_h[i].max(right_h[i]);
            if let Some(p) = order[i].1 {
                if order[i].2 { left_h[p] = h } else { right_h[p] = h }
            }
        }
        true
    }
}
