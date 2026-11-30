impl Solution {
    pub fn count_groups(n: i32, links: Vec<Vec<i32>>) -> i32 {
        let n = n as usize;
        let mut parent: Vec<usize> = (0..n).collect();
        let mut size = vec![1usize; n];
        fn find(parent: &mut [usize], mut x: usize) -> usize {
            while parent[x] != x {
                parent[x] = parent[parent[x]];
                x = parent[x];
            }
            x
        }
        let mut groups = n as i32;
        for l in &links {
            let (mut a, mut b) = (find(&mut parent, l[0] as usize), find(&mut parent, l[1] as usize));
            if a == b {
                continue;
            }
            if size[a] < size[b] {
                std::mem::swap(&mut a, &mut b);
            }
            parent[b] = a;
            size[a] += size[b];
            groups -= 1;
        }
        groups
    }
}
