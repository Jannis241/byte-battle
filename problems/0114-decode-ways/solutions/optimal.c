int numDecodings(char* s) {
    int n = (int)strlen(s);
    int prev2 = 1, prev1 = s[0] == '0' ? 0 : 1; /* prefixes of length i - 2 and i - 1 */
    for (int i = 2; i <= n; i++) {
        int cur = 0;
        if (s[i - 1] != '0') cur += prev1;                                   /* one-digit code */
        if (s[i - 2] == '1' || (s[i - 2] == '2' && s[i - 1] <= '6')) cur += prev2; /* 10..26 */
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
