impl Solution {
    pub fn reverse_groups(head: Option<Box<ListNode>>, k: i32) -> Option<Box<ListNode>> {
        // detach the nodes, reverse full groups of k in the vector, relink
        let k = k as usize;
        let mut nodes: Vec<Box<ListNode>> = Vec::new();
        let mut cur = head;
        while let Some(mut node) = cur {
            cur = node.next.take();
            nodes.push(node);
        }
        let full = nodes.len() / k * k;
        for chunk in nodes[..full].chunks_mut(k) {
            chunk.reverse();
        }
        let mut result = None;
        for mut node in nodes.into_iter().rev() {
            node.next = result;
            result = Some(node);
        }
        result
    }
}
