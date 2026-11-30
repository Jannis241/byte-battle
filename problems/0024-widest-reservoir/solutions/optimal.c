int maxReservoir(int* walls, int wallsSize) {
    int left = 0, right = wallsSize - 1, best = 0;
    while (left < right) {
        int width = right - left;
        int water;
        if (walls[left] <= walls[right]) {
            water = walls[left] * width;
            left++;
        } else {
            water = walls[right] * width;
            right--;
        }
        if (water > best) best = water;
    }
    return best;
}
