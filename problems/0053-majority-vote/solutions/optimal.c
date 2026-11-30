int majority(int* votes, int votesSize) {
    int candidate = 0, count = 0;
    for (int i = 0; i < votesSize; i++) {
        if (count == 0) candidate = votes[i];
        count += votes[i] == candidate ? 1 : -1;
    }
    return candidate;
}
