void sortColors(int* colors, int colorsSize) {
    int low = 0, mid = 0, high = colorsSize - 1;
    while (mid <= high) {
        if (colors[mid] == 0) {
            int t = colors[low];
            colors[low++] = colors[mid];
            colors[mid++] = t;
        } else if (colors[mid] == 1) {
            mid++;
        } else {
            int t = colors[high];
            colors[high--] = colors[mid];
            colors[mid] = t;
        }
    }
}
