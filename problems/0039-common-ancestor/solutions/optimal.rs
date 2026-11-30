use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn common_ancestor(root: Option<Rc<RefCell<TreeNode>>>, p: i32, q: i32) -> i32 {
        // iterative post-order; counts[i] = targets found in the subtree of order[i]
        type Node = Rc<RefCell<TreeNode>>;
        let mut order: Vec<(Node, Option<usize>)> = Vec::new(); // (node, parent index)
        let mut stack: Vec<(Node, Option<usize>)> = root.into_iter().map(|r| (r, None)).collect();
        while let Some((node, parent)) = stack.pop() {
            let idx = order.len();
            {
                let n = node.borrow();
                if let Some(l) = &n.left {
                    stack.push((Rc::clone(l), Some(idx)));
                }
                if let Some(r) = &n.right {
                    stack.push((Rc::clone(r), Some(idx)));
                }
            }
            order.push((node, parent));
        }
        // children come after their parent in `order`: walk backwards
        let mut counts = vec![0u8; order.len()];
        for i in (0..order.len()).rev() {
            let v = order[i].0.borrow().val;
            counts[i] += (v == p) as u8 + (v == q) as u8;
            if counts[i] == 2 {
                return v;
            }
            if let Some(parent) = order[i].1 {
                counts[parent] += counts[i];
            }
        }
        0
    }
}
