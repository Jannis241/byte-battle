impl Solution {
    pub fn middle_node(head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
        // Box owns its successor, so walk with references to count, then take ownership
        let mut n = 0;
        let mut cur = &head;
        while let Some(node) = cur {
            n += 1;
            cur = &node.next;
        }
        let mut head = head;
        for _ in 0..n / 2 {
            head = head.unwrap().next;
        }
        head
    }
}
