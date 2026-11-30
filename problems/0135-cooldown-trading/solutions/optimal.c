int maxTradingProfit(int* prices, int pricesSize) {
    /* best profit in each situation at the end of the day */
    int hold = INT_MIN / 2, sold = 0, rest = 0;
    for (int i = 0; i < pricesSize; i++) {
        int h = hold, s = sold, r = rest; /* yesterday's values */
        hold = h > r - prices[i] ? h : r - prices[i];
        sold = h + prices[i];
        rest = r > s ? r : s;
    }
    return sold > rest ? sold : rest;
}
