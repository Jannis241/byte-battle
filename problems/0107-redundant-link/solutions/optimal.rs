impl Solution {
    pub fn redundant_link(edges: Vec<Vec<i32>>) -> Vec<i32> {
        let n = edges.len();
        let mut parent: Vec<usize> = (0..=n).collect();
        let mut size = vec![1usize; n + 1];
        fn find(parent: &mut [usize], mut x: usize) -> usize {
            while parent[x] != x {
                parent[x] = parent[parent[x]]; // path compression (halving)
                x = parent[x];
            }
            x
        }
        for e in &edges {
            let (mut ra, mut rb) = (find(&mut parent, e[0] as usize), find(&mut parent, e[1] as usize));
            if ra == rb {
                return e.clone(); // already connected: this link closes the cycle
            }
            if size[ra] < size[rb] {
                std::mem::swap(&mut ra, &mut rb);
            }
            parent[rb] = ra; // union by size
            size[ra] += size[rb];
        }
        vec![]
    }
}
