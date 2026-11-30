bool canMakeTarget(int** triplets, int tripletsSize, int* tripletsColSize, int* target, int targetSize) {
    int best[3] = {0, 0, 0};
    for (int i = 0; i < tripletsSize; i++) {
        int* t = triplets[i];
        if (t[0] <= target[0] && t[1] <= target[1] && t[2] <= target[2]) { /* never overshoots: merge it in */
            for (int j = 0; j < 3; j++)
                if (t[j] > best[j]) best[j] = t[j];
        }
    }
    return best[0] == target[0] && best[1] == target[1] && best[2] == target[2];
}
