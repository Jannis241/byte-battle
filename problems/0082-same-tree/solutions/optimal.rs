use std::cell::RefCell;
use std::rc::Rc;

type Node = Option<Rc<RefCell<TreeNode>>>;

impl Solution {
    pub fn same_tree(a: Node, b: Node) -> bool {
        let mut stack: Vec<(Node, Node)> = vec![(a, b)];
        while let Some(pair) = stack.pop() {
            match pair {
                (None, None) => continue,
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
}
