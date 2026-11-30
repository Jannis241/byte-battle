impl Solution {
    pub fn reorder_list(mut head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
        // Boxes own their successors, so detach all nodes, then relink them in the new order
        let mut nodes: Vec<Box<ListNode>> = Vec::new();
        let mut cur = head.take();
        while let Some(mut node) = cur {
            cur = node.next.take();
            nodes.push(node);
        }
        let n = nodes.len();
        let mut order = Vec::with_capacity(n);
        let (mut i, mut j) = (0usize, n - 1);
        while i <= j {
            order.push(i);
            if i != j {
                order.push(j);
            }
            i += 1;
            if j == 0 {
                break;
            }
            j -= 1;
        }
        let mut slots: Vec<Option<Box<ListNode>>> = nodes.into_iter().map(Some).collect();
        let mut rebuilt: Option<Box<ListNode>> = None;
        for &k in order.iter().rev() {
            let mut node = slots[k].take().unwrap();
            node.next = rebuilt;
            rebuilt = Some(node);
        }
        rebuilt
    }
}
