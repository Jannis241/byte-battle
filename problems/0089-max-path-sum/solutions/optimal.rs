use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn max_path_sum(root: Option<Rc<RefCell<TreeNode>>>) -> i32 {
        type Node = Rc<RefCell<TreeNode>>;
        // pre-order with parent links; walking it backwards visits children before parents
        let mut order: Vec<(i32, Option<usize>)> = Vec::new(); // (value, parent)
        let mut stack: Vec<(Node, Option<usize>)> = root.into_iter().map(|r| (r, None)).collect();
        while let Some((node, parent)) = stack.pop() {
            let idx = order.len();
            let n = node.borrow();
            order.push((n.val, parent));
            if let Some(l) = &n.left {
                stack.push((Rc::clone(l), Some(idx)));
            }
            if let Some(r) = &n.right {
                stack.push((Rc::clone(r), Some(idx)));
            }
        }
        // per node: sum and maximum of the non-negative gains of its children
        let mut sum_children = vec![0i32; order.len()];
        let mut best_child = vec![0i32; order.len()];
        let mut best = i32::MIN;
        for i in (0..order.len()).rev() {
            let (val, parent) = order[i];
            best = best.max(val + sum_children[i]);
            let gain = (val + best_child[i]).max(0);
            if let Some(p) = parent {
                sum_children[p] += gain;
                best_child[p] = best_child[p].max(gain);
            }
        }
        best
    }
}
