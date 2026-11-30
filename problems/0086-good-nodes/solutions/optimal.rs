use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn good_nodes(root: Option<Rc<RefCell<TreeNode>>>) -> i32 {
        let mut good = 0;
        let mut stack: Vec<(Rc<RefCell<TreeNode>>, i32)> = root.into_iter().map(|r| (r, i32::MIN)).collect();
        while let Some((node, best)) = stack.pop() {
            let n = node.borrow();
            if n.val >= best {
                good += 1;
            }
            let best = best.max(n.val);
            if let Some(l) = &n.left {
                stack.push((Rc::clone(l), best));
            }
            if let Some(r) = &n.right {
                stack.push((Rc::clone(r), best));
            }
        }
        good
    }
}
