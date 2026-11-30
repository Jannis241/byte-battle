int quietHeist(int* loot, int lootSize) {
    int take = 0, skip = 0;
    for (int i = 0; i < lootSize; i++) {
        int new_take = skip + loot[i];
        if (take > skip) skip = take;
        take = new_take;
    }
    return take > skip ? take : skip;
}
