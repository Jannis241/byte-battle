impl Solution {
    pub fn quiet_heist(loot: Vec<i32>) -> i32 {
        let (mut take, mut skip) = (0i32, 0i32);
        for x in loot {
            let new_take = skip + x;
            skip = skip.max(take);
            take = new_take;
        }
        take.max(skip)
    }
}
