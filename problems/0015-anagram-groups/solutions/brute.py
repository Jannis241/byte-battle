class Solution:
    def groupAnagrams(self, words: List[str]) -> List[List[str]]:
        used = [False] * len(words)
        groups = []
        for i, w in enumerate(words):
            if used[i]:
                continue
            used[i] = True
            group = [w]
            letters = Counter(w)
            for j in range(i + 1, len(words)):
                if not used[j] and Counter(words[j]) == letters:
                    used[j] = True
                    group.append(words[j])
            groups.append(group)
        return groups
