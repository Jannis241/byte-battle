int coinWays(int amount, int* coins, int coinsSize) {
    /* unsigned: intermediate counts for smaller amounts may overflow; the final one fits */
    unsigned long long* ways = calloc(amount + 1, sizeof(unsigned long long));
    ways[0] = 1; /* one way to pay 0: no coins */
    for (int i = 0; i < coinsSize; i++) /* coin types one after another */
        for (int a = coins[i]; a <= amount; a++) ways[a] += ways[a - coins[i]];
    int answer = (int)ways[amount];
    free(ways);
    return answer;
}
