bool searchMatrix(int** matrix, int matrixSize, int* matrixColSize, int target) {
    int n = matrixColSize[0];
    int lo = 0, hi = matrixSize * n - 1;
    while (lo <= hi) {
        int k = lo + (hi - lo) / 2;
        int value = matrix[k / n][k % n];
        if (value == target) return true;
        if (value < target) lo = k + 1;
        else hi = k - 1;
    }
    return false;
}
