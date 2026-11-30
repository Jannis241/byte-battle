int longestUniqueRun(char* s) {
    int last[128];
    for (int i = 0; i < 128; i++) last[i] = -1;
    int left = 0, best = 0;
    for (int right = 0; s[right]; right++) {
        unsigned char ch = (unsigned char)s[right];
        if (last[ch] >= left) left = last[ch] + 1;
        last[ch] = right;
        if (right - left + 1 > best) best = right - left + 1;
    }
    return best;
}
