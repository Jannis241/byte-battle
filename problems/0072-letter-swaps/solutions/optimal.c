int longestSameRun(char* s, int k) {
    int count[26] = {0};
    int left = 0, maxCount = 0, n = 0;
    for (int right = 0; s[right]; right++, n++) {
        int i = s[right] - 'A';
        if (++count[i] > maxCount) maxCount = count[i];
        if (right - left + 1 - maxCount > k) count[s[left++] - 'A']--;
    }
    return n - left;
}
