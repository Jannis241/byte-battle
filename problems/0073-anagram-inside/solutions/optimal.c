bool containsAnagram(char* pattern, char* text) {
    int m = (int)strlen(pattern), n = (int)strlen(text);
    if (m > n) return false;
    int need[26] = {0}, have[26] = {0};
    for (int i = 0; i < m; i++) {
        need[pattern[i] - 'a']++;
        have[text[i] - 'a']++;
    }
    int matches = 0;
    for (int i = 0; i < 26; i++) matches += need[i] == have[i];
    for (int right = m;; right++) {
        if (matches == 26) return true;
        if (right == n) return false;
        int in = text[right] - 'a', out = text[right - m] - 'a';
        matches -= have[in] == need[in];
        have[in]++;
        matches += have[in] == need[in];
        matches -= have[out] == need[out];
        have[out]--;
        matches += have[out] == need[out];
    }
}
