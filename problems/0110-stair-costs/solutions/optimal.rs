impl Solution {
    pub fn min_cost_climb(cost: Vec<i32>) -> i32 {
        let (mut a, mut b) = (0, 0); // cheapest way to arrive at step i - 2 and step i - 1
        for i in 2..=cost.len() {
            let next = (b + cost[i - 1]).min(a + cost[i - 2]);
            a = b;
            b = next;
        }
        b
    }
}
