impl Solution {
    pub fn trip_route(tickets: Vec<Vec<String>>) -> Vec<String> {
        let mut out: HashMap<String, Vec<String>> = HashMap::new();
        for t in &tickets {
            out.entry(t[0].clone()).or_default().push(t[1].clone());
        }
        for dests in out.values_mut() {
            dests.sort_unstable_by(|a, b| b.cmp(a)); // descending, so pop() returns the smallest
        }
        let mut stack = vec!["HUB".to_string()];
        let mut route = Vec::new();
        while let Some(top) = stack.last() {
            match out.get_mut(top).and_then(|d| d.pop()) {
                Some(next) => stack.push(next), // keep walking
                None => route.push(stack.pop().unwrap()), // dead end: belongs at the end
            }
        }
        route.reverse();
        route
    }
}
