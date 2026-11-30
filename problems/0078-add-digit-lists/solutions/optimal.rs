impl Solution {
    pub fn add_lists(a: Option<Box<ListNode>>, b: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
        let (mut a, mut b) = (a.as_deref(), b.as_deref());
        let mut digits = Vec::new();
        let mut carry = 0;
        while a.is_some() || b.is_some() || carry > 0 {
            let total = carry + a.map_or(0, |n| n.val) + b.map_or(0, |n| n.val);
            digits.push(total % 10);
            carry = total / 10;
            a = a.and_then(|n| n.next.as_deref());
            b = b.and_then(|n| n.next.as_deref());
        }
        let mut head = None;
        for d in digits.into_iter().rev() {
            let mut node = Box::new(ListNode::new(d));
            node.next = head;
            head = Some(node);
        }
        head
    }
}
