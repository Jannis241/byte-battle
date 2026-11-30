int maxPopScore(int* nums, int numsSize) {
    int m = numsSize + 2;
    int* v = malloc(sizeof(int) * m);
    v[0] = v[m - 1] = 1;
    for (int i = 0; i < numsSize; i++) v[i + 1] = nums[i];
    int* best = calloc((size_t)m * m, sizeof(int)); /* best[l * m + r]: pop everything strictly between l and r */
    for (int length = 2; length < m; length++)
        for (int l = 0; l + length < m; l++) {
            int r = l + length, top = 0;
            for (int k = l + 1; k < r; k++) { /* k is popped last: l and r are its neighbours then */
                int score = best[l * m + k] + v[l] * v[k] * v[r] + best[k * m + r];
                if (score > top) top = score;
            }
            best[l * m + r] = top;
        }
    int answer = best[m - 1];
    free(v);
    free(best);
    return answer;
}
