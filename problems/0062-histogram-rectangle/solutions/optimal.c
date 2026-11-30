int largestRectangle(int* heights, int heightsSize) {
    int* stack = malloc(sizeof(int) * (heightsSize + 1));
    int top = 0, best = 0;
    for (int i = 0; i <= heightsSize; i++) {
        int h = i < heightsSize ? heights[i] : 0; /* sentinel */
        while (top > 0 && heights[stack[top - 1]] > h) {
            int height = heights[stack[--top]];
            int left = top > 0 ? stack[top - 1] : -1;
            int area = height * (i - left - 1);
            if (area > best) best = area;
        }
        stack[top++] = i;
    }
    free(stack);
    return best;
}
