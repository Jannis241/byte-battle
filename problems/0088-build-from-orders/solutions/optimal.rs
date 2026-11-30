use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    /// Iterative: the stack holds the path of nodes still waiting for a right child.
    pub fn build_tree(preorder: Vec<i32>, inorder: Vec<i32>) -> Option<Rc<RefCell<TreeNode>>> {
        let root = Rc::new(RefCell::new(TreeNode::new(preorder[0])));
        let mut stack = vec![Rc::clone(&root)];
        let mut j = 0; // next position in inorder
        for &v in &preorder[1..] {
            let node = Rc::new(RefCell::new(TreeNode::new(v)));
            let top = Rc::clone(stack.last().unwrap());
            if top.borrow().val != inorder[j] {
                // the top's left subtree is not finished: v is its left child
                top.borrow_mut().left = Some(Rc::clone(&node));
            } else {
                // pop all nodes whose left side is complete; v is the right child of the last one
                let mut parent = top;
                while let Some(last) = stack.last() {
                    if last.borrow().val != inorder[j] {
                        break;
                    }
                    parent = stack.pop().unwrap();
                    j += 1;
                }
                parent.borrow_mut().right = Some(Rc::clone(&node));
            }
            stack.push(node);
        }
        Some(root)
    }
}
