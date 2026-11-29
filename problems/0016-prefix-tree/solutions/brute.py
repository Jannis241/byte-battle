class PrefixTree:

    def __init__(self):
        self.words = set()

    def insert(self, word: str) -> None:
        self.words.add(word)

    def contains(self, word: str) -> bool:
        return word in self.words

    def hasPrefix(self, prefix: str) -> bool:
        return any(w.startswith(prefix) for w in self.words)
