static int find(int* parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

bool validTree(int n, int** edges, int edgesSize, int* edgesColSize) {
    (void)edgesColSize;
    if (edgesSize != n - 1) return false; /* a tree has exactly n - 1 edges */
    int* parent = malloc(sizeof(int) * n);
    for (int i = 0; i < n; i++) parent[i] = i;
    bool ok = true;
    for (int i = 0; i < edgesSize && ok; i++) {
        int ra = find(parent, edges[i][0]), rb = find(parent, edges[i][1]);
        if (ra == rb) ok = false; /* this edge closes a cycle */
        else parent[ra] = rb;
    }
    free(parent);
    return ok;
}
