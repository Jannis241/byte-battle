impl Solution {
    pub fn count_convoys(target: i32, position: Vec<i32>, speed: Vec<i32>) -> i32 {
        let mut cars: Vec<(i64, i64)> = position.iter().zip(&speed).map(|(&p, &s)| (p as i64, s as i64)).collect();
        cars.sort_unstable_by(|a, b| b.0.cmp(&a.0)); // closest to the target first
        let mut convoys = 0;
        let (mut lead_d, mut lead_s) = (0i64, 1i64);
        for (p, s) in cars {
            let d = target as i64 - p;
            if convoys == 0 || d * lead_s > lead_d * s {
                convoys += 1;
                lead_d = d;
                lead_s = s;
            }
        }
        convoys
    }
}
