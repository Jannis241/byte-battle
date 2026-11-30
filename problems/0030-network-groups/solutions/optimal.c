static int find_root(int* parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int countGroups(int n, int** links, int linksSize, int* linksColSize) {
    (void)linksColSize;
    int *parent = malloc(sizeof(int) * n);
    int *size = malloc(sizeof(int) * n);
    for (int i = 0; i < n; i++) {
        parent[i] = i;
        size[i] = 1;
    }
    int groups = n;
    for (int i = 0; i < linksSize; i++) {
        int a = find_root(parent, links[i][0]);
        int b = find_root(parent, links[i][1]);
        if (a == b) continue;
        if (size[a] < size[b]) {
            int t = a;
            a = b;
            b = t;
        }
        parent[b] = a;
        size[a] += size[b];
        groups--;
    }
    free(parent);
    free(size);
    return groups;
}
