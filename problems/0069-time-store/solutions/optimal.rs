use std::collections::HashMap;

struct TimeStore {
    /// key -> (timestamp, value) in increasing timestamp order
    history: HashMap<String, Vec<(i32, String)>>,
}

impl TimeStore {
    fn new() -> Self {
        TimeStore { history: HashMap::new() }
    }

    fn set(&mut self, key: String, value: String, timestamp: i32) {
        self.history.entry(key).or_default().push((timestamp, value));
    }

    fn get(&self, key: String, timestamp: i32) -> String {
        match self.history.get(&key) {
            None => String::new(),
            Some(list) => {
                // number of entries with time <= timestamp
                let i = list.partition_point(|(t, _)| *t <= timestamp);
                if i == 0 { String::new() } else { list[i - 1].1.clone() }
            }
        }
    }
}
