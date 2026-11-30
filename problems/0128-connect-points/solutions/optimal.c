int minWiring(int** points, int pointsSize, int* pointsColSize) {
    int n = pointsSize;
    int* dist = malloc(sizeof(int) * n); /* cheapest wire from each point to the tree */
    bool* inTree = calloc(n, sizeof(bool));
    for (int v = 0; v < n; v++) dist[v] = INT_MAX;
    dist[0] = 0;
    int total = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int v = 0; v < n; v++)
            if (!inTree[v] && (u == -1 || dist[v] < dist[u])) u = v;
        inTree[u] = true;
        total += dist[u];
        for (int v = 0; v < n; v++) {
            if (inTree[v]) continue;
            int d = abs(points[u][0] - points[v][0]) + abs(points[u][1] - points[v][1]);
            if (d < dist[v]) dist[v] = d;
        }
    }
    free(dist);
    free(inTree);
    return total;
}
