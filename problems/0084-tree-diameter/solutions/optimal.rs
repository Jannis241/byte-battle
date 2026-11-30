use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn diameter(root: Option<Rc<RefCell<TreeNode>>>) -> i32 {
        type Node = Rc<RefCell<TreeNode>>;
        // pre-order with parent links; backwards = children before parents
        let mut order: Vec<(Node, Option<usize>, bool)> = Vec::new();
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
        let (mut lh, mut rh) = (vec![0i32; order.len()], vec![0i32; order.len()]);
        let mut best = 0;
        for i in (0..order.len()).rev() {
            best = best.max(lh[i] + rh[i]);
            let d = 1 + lh[i].max(rh[i]);
            if let Some(p) = order[i].1 {
                if order[i].2 { lh[p] = d } else { rh[p] = d }
            }
        }
        best
    }
}
