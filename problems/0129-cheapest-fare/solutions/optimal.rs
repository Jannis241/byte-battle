impl Solution {
    pub fn cheapest_fare(n: i32, flights: Vec<Vec<i32>>, src: i32, dst: i32, k: i32) -> i32 {
        const INF: i32 = i32::MAX;
        let mut price = vec![INF; n as usize]; // cheapest price with at most i flights after round i
        price[src as usize] = 0;
        for _ in 0..=k {
            let mut nxt = price.clone(); // read only the previous round
            for f in &flights {
                let (a, b, p) = (f[0] as usize, f[1] as usize, f[2]);
                if price[a] != INF && price[a] + p < nxt[b] {
                    nxt[b] = price[a] + p;
                }
            }
            price = nxt;
        }
        if price[dst as usize] == INF { -1 } else { price[dst as usize] }
    }
}
