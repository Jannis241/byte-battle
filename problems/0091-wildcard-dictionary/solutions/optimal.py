class WordDictionary:

    def __init__(self):
        self.root = {}

    def addWord(self, word: str) -> None:
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node['$'] = True

    def search(self, pattern: str) -> bool:
        def dfs(node, i):
            while i < len(pattern):
                ch = pattern[i]
                if ch == '.':
                    return any(key != '$' and dfs(child, i + 1) for key, child in node.items())
                node = node.get(ch)
                if node is None:
                    return False
                i += 1
            return '$' in node

        return dfs(self.root, 0)
