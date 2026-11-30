static int step(int x) {
    int total = 0;
    while (x > 0) {
        int d = x % 10;
        total += d * d;
        x /= 10;
    }
    return total;
}

bool isHappy(int n) {
    int slow = n, fast = step(n); /* Floyd: fast moves two steps per round */
    while (fast != 1 && slow != fast) {
        slow = step(slow);
        fast = step(step(fast));
    }
    return fast == 1;
}
