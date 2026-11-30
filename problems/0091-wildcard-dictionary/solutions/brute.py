class WordDictionary:

    def __init__(self):
        self.words = []

    def addWord(self, word: str) -> None:
        self.words.append(word)

    def search(self, pattern: str) -> bool:
        for w in self.words:
            if len(w) != len(pattern):
                continue
            ok = True
            for a, b in zip(w, pattern):
                if b != '.' and a != b:
                    ok = False
                    break
            if ok:
                return True
        return False
