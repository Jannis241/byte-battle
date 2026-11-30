impl Solution {
    pub fn is_happy(n: i32) -> bool {
        fn step(mut x: i32) -> i32 {
            let mut total = 0;
            while x > 0 {
                let d = x % 10;
                total += d * d;
                x /= 10;
            }
            total
        }
        // Floyd: fast moves two steps per round
        let (mut slow, mut fast) = (n, step(n));
        while fast != 1 && slow != fast {
            slow = step(slow);
            fast = step(step(fast));
        }
        fast == 1
    }
}
