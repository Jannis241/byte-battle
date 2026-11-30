bool isShuffle(char* a, char* b) {
    if (strlen(a) != strlen(b)) return false;
    int count[26] = {0};
    for (int i = 0; a[i]; i++) {
        count[a[i] - 'a']++;
        count[b[i] - 'a']--;
    }
    for (int i = 0; i < 26; i++)
        if (count[i] != 0) return false;
    return true;
}
