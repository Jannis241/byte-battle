use std::cell::RefCell;
use std::rc::Rc;

type Node = Option<Rc<RefCell<TreeNode>>>;

fn same(a: &Node, b: &Node) -> bool {
    let mut stack: Vec<(Node, Node)> = vec![(a.clone(), b.clone())];
    while let Some(pair) = stack.pop() {
        match pair {
            (None, None) => {}
            (Some(x), Some(y)) => {
                let (x, y) = (x.borrow(), y.borrow());
                if x.val != y.val {
                    return false;
                }
                stack.push((x.left.clone(), y.left.clone()));
                stack.push((x.right.clone(), y.right.clone()));
            }
            _ => return false,
        }
    }
    true
}

impl Solution {
    pub fn is_subtree(root: Node, sub: Node) -> bool {
        let target = sub.as_ref().map(|s| s.borrow().val);
        let mut stack: Vec<Rc<RefCell<TreeNode>>> = root.into_iter().collect();
        while let Some(node) = stack.pop() {
            let n = node.borrow();
            if Some(n.val) == target && same(&Some(Rc::clone(&node)), &sub) {
                return true;
            }
            stack.extend(n.left.iter().cloned());
            stack.extend(n.right.iter().cloned());
        }
        false
    }
}
