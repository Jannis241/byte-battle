typedef struct {
    int position, speed;
} Car;

static int closest_first(const void* a, const void* b) {
    int x = ((const Car*)a)->position, y = ((const Car*)b)->position;
    return (y > x) - (y < x);
}

int countConvoys(int target, int* position, int positionSize, int* speed, int speedSize) {
    (void)speedSize;
    Car* cars = malloc(sizeof(Car) * positionSize);
    for (int i = 0; i < positionSize; i++) cars[i] = (Car){position[i], speed[i]};
    qsort(cars, positionSize, sizeof(Car), closest_first);
    int convoys = 0;
    long long lead_d = 0, lead_s = 1;
    for (int i = 0; i < positionSize; i++) {
        long long d = (long long)target - cars[i].position, s = cars[i].speed;
        if (convoys == 0 || d * lead_s > lead_d * s) {
            convoys++;
            lead_d = d;
            lead_s = s;
        }
    }
    free(cars);
    return convoys;
}
