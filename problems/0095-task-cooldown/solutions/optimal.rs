use std::collections::{BinaryHeap, VecDeque};

impl Solution {
    pub fn least_interval(tasks: Vec<char>, n: i32) -> i32 {
        let mut counts = [0i32; 26];
        for t in tasks {
            counts[(t as u8 - b'A') as usize] += 1;
        }
        let mut heap: BinaryHeap<i32> = counts.into_iter().filter(|&c| c > 0).collect();
        let mut cooling: VecDeque<(i32, i32)> = VecDeque::new(); // (remaining, time when ready)
        let mut time = 0;
        while !heap.is_empty() || !cooling.is_empty() {
            time += 1;
            match heap.pop() {
                Some(count) => {
                    if count > 1 {
                        cooling.push_back((count - 1, time + n));
                    }
                }
                None => time = cooling.front().unwrap().1, // idle until the next kind is ready
            }
            if let Some(&(count, ready)) = cooling.front() {
                if ready == time {
                    cooling.pop_front();
                    heap.push(count);
                }
            }
        }
        time
    }
}
