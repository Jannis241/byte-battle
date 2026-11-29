int fewestCoins(int* coins, int coinsSize, int amount) {
    int infinity = amount + 1;
    int *best = malloc(sizeof(int) * (amount + 1));
    best[0] = 0;
    for (int a = 1; a <= amount; a++) {
        best[a] = infinity;
        for (int i = 0; i < coinsSize; i++) {
            int c = coins[i];
            if (c <= a && best[a - c] + 1 < best[a]) best[a] = best[a - c] + 1;
        }
    }
    int result = best[amount] <= amount ? best[amount] : -1;
    free(best);
    return result;
}
