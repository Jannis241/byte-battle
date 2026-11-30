int maxProfit(int* prices, int pricesSize) {
    int low = prices[0], best = 0;
    for (int i = 0; i < pricesSize; i++) {
        if (prices[i] - low > best) best = prices[i] - low;
        if (prices[i] < low) low = prices[i];
    }
    return best;
}
