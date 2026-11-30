/* Counting formula (see the editorial): the most frequent kinds need (c - 1) rows of
   length n + 1 plus a last row; if there are more tasks than slots, no idle time is needed. */
int leastInterval(char* tasks, int tasksSize, int n) {
    int counts[26] = {0};
    for (int i = 0; i < tasksSize; i++) counts[tasks[i] - 'A']++;
    int top = 0, width = 0;
    for (int i = 0; i < 26; i++) {
        if (counts[i] > top) {
            top = counts[i];
            width = 1;
        } else if (counts[i] == top) {
            width++;
        }
    }
    int slots = (top - 1) * (n + 1) + width;
    return slots > tasksSize ? slots : tasksSize;
}
