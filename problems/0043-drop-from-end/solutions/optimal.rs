impl Solution {
    pub fn drop_from_end(head: Option<Box<ListNode>>, k: i32) -> Option<Box<ListNode>> {
        // count first: with Box links, two moving references into one list do not borrow-check
        let mut n = 0;
        let mut cur = &head;
        while let Some(node) = cur {
            n += 1;
            cur = &node.next;
        }
        let mut dummy = Box::new(ListNode { val: 0, next: head });
        let mut prev = &mut dummy;
        for _ in 0..(n - k) {
            prev = prev.next.as_mut().unwrap();
        }
        let removed = prev.next.take();
        prev.next = removed.and_then(|node| node.next);
        dummy.next
    }
}
