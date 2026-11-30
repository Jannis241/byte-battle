static int find(int* parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]]; /* path compression (halving) */
        x = parent[x];
    }
    return x;
}

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* redundantLink(int** edges, int edgesSize, int* edgesColSize, int* returnSize) {
    (void)edgesColSize;
    int n = edgesSize;
    int* parent = malloc(sizeof(int) * (n + 1));
    int* size = malloc(sizeof(int) * (n + 1));
    for (int i = 0; i <= n; i++) {
        parent[i] = i;
        size[i] = 1;
    }
    int* answer = malloc(sizeof(int) * 2);
    *returnSize = 0;
    for (int i = 0; i < n; i++) {
        int ra = find(parent, edges[i][0]), rb = find(parent, edges[i][1]);
        if (ra == rb) { /* already connected: this link closes the cycle */
            answer[0] = edges[i][0];
            answer[1] = edges[i][1];
            *returnSize = 2;
            break;
        }
        if (size[ra] < size[rb]) {
            int t = ra;
            ra = rb;
            rb = t;
        }
        parent[rb] = ra; /* union by size */
        size[ra] += size[rb];
    }
    free(parent);
    free(size);
    return answer;
}
