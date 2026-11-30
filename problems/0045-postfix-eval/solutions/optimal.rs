impl Solution {
    pub fn evaluate(tokens: Vec<String>) -> i32 {
        let mut stack: Vec<i64> = Vec::with_capacity(tokens.len());
        for tok in &tokens {
            match tok.as_str() {
                "+" | "-" | "*" | "/" => {
                    let b = stack.pop().unwrap();
                    let a = stack.pop().unwrap();
                    stack.push(match tok.as_str() {
                        "+" => a + b,
                        "-" => a - b,
                        "*" => a * b,
                        _ => a / b, // integer division truncates towards zero
                    });
                }
                number => stack.push(number.parse().unwrap()),
            }
        }
        stack[0] as i32
    }
}
