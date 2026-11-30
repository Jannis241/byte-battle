int countPalindromes(char* s) {
    int n = (int)strlen(s), count = 0;
    for (int centre = 0; centre < 2 * n - 1; centre++) {
        int left = centre / 2, right = (centre + 1) / 2;
        while (left >= 0 && right < n && s[left] == s[right]) {
            count++; /* s[left..right] is a palindrome */
            left--;
            right++;
        }
    }
    return count;
}
