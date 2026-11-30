char* longestPalindrome(char* s) {
    int n = (int)strlen(s), bestStart = 0, bestLen = 1;
    for (int centre = 0; centre < 2 * n - 1; centre++) {
        int left = centre / 2, right = (centre + 1) / 2; /* a character or the gap after it */
        while (left >= 0 && right < n && s[left] == s[right]) {
            left--;
            right++;
        }
        int length = right - left - 1;
        if (length > bestLen) { /* strictly longer: ties keep the leftmost */
            bestStart = left + 1;
            bestLen = length;
        }
    }
    char* out = malloc(bestLen + 1);
    memcpy(out, s + bestStart, bestLen);
    out[bestLen] = '\0';
    return out;
}
