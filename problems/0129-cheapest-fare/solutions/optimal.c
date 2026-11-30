int cheapestFare(int n, int** flights, int flightsSize, int* flightsColSize, int src, int dst, int k) {
    int* price = malloc(sizeof(int) * n); /* cheapest price with at most i flights after round i */
    int* nxt = malloc(sizeof(int) * n);
    for (int v = 0; v < n; v++) price[v] = INT_MAX;
    price[src] = 0;
    for (int round = 0; round <= k; round++) {
        memcpy(nxt, price, sizeof(int) * n); /* read only the previous round */
        for (int i = 0; i < flightsSize; i++) {
            int a = flights[i][0], b = flights[i][1], p = flights[i][2];
            if (price[a] != INT_MAX && price[a] + p < nxt[b]) nxt[b] = price[a] + p;
        }
        int* tmp = price; price = nxt; nxt = tmp;
    }
    int ans = price[dst] == INT_MAX ? -1 : price[dst];
    free(price);
    free(nxt);
    return ans;
}
