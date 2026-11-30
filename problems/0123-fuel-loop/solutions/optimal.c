int loopStart(int* fuel, int fuelSize, int* cost, int costSize) {
    long long total = 0, tank = 0;
    int start = 0;
    for (int i = 0; i < fuelSize; i++) {
        int gain = fuel[i] - cost[i];
        total += gain;
        tank += gain;
        if (tank < 0) { /* starting at `start` fails here – so does every station up to i */
            start = i + 1;
            tank = 0;
        }
    }
    return total >= 0 ? start : -1;
}
