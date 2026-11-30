int minCostClimb(int* cost, int costSize) {
    int a = 0, b = 0; /* cheapest way to arrive at step i - 2 and step i - 1 */
    for (int i = 2; i <= costSize; i++) {
        int viaOne = b + cost[i - 1], viaTwo = a + cost[i - 2];
        a = b;
        b = viaOne < viaTwo ? viaOne : viaTwo;
    }
    return b;
}
